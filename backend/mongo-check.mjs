// Diagnostic: node mongo-check.mjs  (or: npm run db:check)
// Tests DNS SRV resolution + Atlas connection using backend/.env, with hints.
import 'dotenv/config';
import dns from 'node:dns/promises';
import { MongoClient } from 'mongodb';

const uri = (process.env.MONGODB_URI || '').trim();
const host = uri.match(/@([^/?]+)/)?.[1] || '(unknown)';
console.log('MONGODB_URI host:', host, '| db:', uri.match(/net\/([^?]+)/)?.[1] || '(default)');
if (!uri) { console.log('❌ MONGODB_URI is empty — backend uses in-memory MongoDB. Paste your Atlas URI into backend/.env'); process.exit(1); }

const servers = (process.env.DNS_SERVERS || '8.8.8.8,8.8.4.4').split(',').map(s => s.trim()).filter(Boolean);
if (uri.startsWith('mongodb+srv://')) {
  console.log('System DNS:', (await import('node:dns')).default.getServers().join(', ') || '(none)');
  console.log('Forcing DNS:', servers.join(', '));
  dns.setServers(servers);
  try {
    const recs = await dns.resolveSrv(`_mongodb._tcp.${host}`);
    console.log('✅ DNS SRV OK:', recs.map(r => `${r.name}:${r.port}`).join(', '));
  } catch (e) {
    console.log(`❌ DNS SRV FAILED (${e.code}): ${e.message}`);
    console.log('   → Your DNS refuses SRV queries. DNS_SERVERS in .env should fix this (needs backend restart), or set Wi-Fi/Ethernet adapter DNS to 8.8.8.8.');
    process.exit(1);
  }
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000, connectTimeoutMS: 10000 });
try {
  await client.connect();
  const dbs = (await client.db().admin().listDatabases()).databases.map(d => d.name);
  console.log('✅ CONNECTED to Atlas. Databases:', dbs.join(', '));
  const dbName = uri.match(/net\/([^?/]+)/)?.[1];
  if (dbName) {
    const cols = (await client.db(dbName).listCollections().toArray()).map(c => c.name);
    console.log(`Database "${dbName}" collections:`, cols.length ? cols.join(', ') : '(none yet — server will auto-seed on start)');
    for (const n of ['products', 'users', 'orders', 'coupons', 'reviews']) {
      if (cols.includes(n)) console.log(`  ${n}: ${(await client.db(dbName).collection(n).countDocuments()).toLocaleString('en-IN')} documents`);
    }
  }
  console.log('🎉 MongoDB is fully connected. Start the backend normally.');
} catch (e) {
  console.log('❌ CONNECT FAILED:', e.message?.slice(0, 400));
  if (/tlsv1 alert|alert internal_error|alert number 80/i.test(e.message || ''))
    console.log('   → Atlas TLS alert usually = YOUR IP IS NOT WHITELISTED. Go to cloud.mongodb.com → your cluster → SECURITY → Network Access → Add IP Address → "Allow Access from Current IP Address" → Confirm. Wait 1–2 min, re-run npm run db:check.\n   → (Your password is not even checked until this passes.)');
  else if (/auth|Unauthorized|bad auth/i.test(e.message || ''))
    console.log('   → Authentication failed: check username/password in MONGODB_URI. URL-encode special characters (@ # % : /) in the password. User must exist under Database Access in Atlas.');
  else if (/querySrv|ECONNREFUSED|ENOTFOUND|getaddrinfo/i.test(e.message || '') || /querySrv|ENOTFOUND/i.test(e.cause?.message || ''))
    console.log('   → DNS problem (see above).');
  process.exit(1);
} finally {
  await client.close().catch(() => {});
}
