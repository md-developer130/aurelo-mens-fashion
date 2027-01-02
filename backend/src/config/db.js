import mongoose from 'mongoose';
import dns from 'node:dns';

let memoryServer = null;

export async function connectDB() {
  // Tolerate quotes/spaces accidentally pasted around the URI in .env
  const uri = (process.env.MONGODB_URI || '').trim().replace(/^["']|["']$/g, '');

  if (!uri) {
    // Production containers (Cloud Run/Docker) must use Atlas: the in-memory
    // fallback is local-dev only, is excluded from the production image, and
    // would lose all data on restart anyway.
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is required in production (set it as a Cloud Run secret / host env var — see DEPLOY.md). The in-memory MongoDB fallback is for local development only.');
    }
    // No Atlas URI configured → local-dev in-memory MongoDB (data resets on restart)
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    console.log('✅ In-memory MongoDB connected (set MONGODB_URI in backend/.env for Atlas persistence)');
    return;
  }

  // mongodb+srv:// needs SRV DNS lookups. Some routers / local DNS proxies
  // refuse SRV queries (ECONNREFUSED), which kills the connection before
  // credentials are even checked — so allow overriding DNS servers via
  // DNS_SERVERS env, defaulting to Google DNS for srv URIs.
  if (uri.startsWith('mongodb+srv://')) {
    const servers = (process.env.DNS_SERVERS || '8.8.8.8,8.8.4.4').split(',').map(s => s.trim()).filter(Boolean);
    dns.setServers(servers);
    console.log(`ℹ️ Using DNS servers for Atlas SRV lookup: ${servers.join(', ')}`);
  }

  // Retry a few times: Atlas free-tier clusters can hibernate/wake slowly and
  // networks hiccup — a short retry absorbs those instead of crashing startup.
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
      console.log(`✅ MongoDB Atlas connected: host=${mongoose.connection.host} db=${mongoose.connection.name}`);
      return;
    } catch (err) {
      lastErr = err;
      console.error(`⚠️ Atlas connect attempt ${attempt}/3 failed: ${err.message?.slice(0, 200)}`);
      if (attempt < 3) {
        await mongoose.disconnect().catch(() => {});
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  }
  {
    const err = lastErr;
    // IMPORTANT: do NOT silently fall back to in-memory when a real URI is set —
    // that hid Atlas failures and made the app look connected while writing nowhere.
    console.error('❌ MongoDB Atlas connection FAILED:', err.message);
    console.error('   Checklist:');
    console.error('   1) Atlas → Network Access → Add IP → "Allow Access from Current IP Address" (a TLS "alert internal_error" usually means your IP is not whitelisted yet)');
    console.error('   2) Username/password in MONGODB_URI are correct (URL-encode special chars like @ # % in the password)');
    console.error('   3) Cluster hostname and database name in the URI are copied exactly from Atlas → Connect');
    console.error('   Run `npm run db:check` in backend/ for a detailed diagnosis.');
    throw err;
  }
}
export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
