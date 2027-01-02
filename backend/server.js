import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { connectDB } from './src/config/db.js';
import authRoutes from './src/routes/authRoutes.js';
import productRoutes from './src/routes/productRoutes.js';
import cartRoutes from './src/routes/cartRoutes.js';
import orderRoutes from './src/routes/orderRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';
import couponRoutes from './src/routes/couponRoutes.js';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// CORS — frontend origin from env (comma-separated allowed)
const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({ origin: (origin, cb) => (!origin || origins.includes(origin) || process.env.NODE_ENV !== 'production') ? cb(null, true) : cb(new Error('CORS blocked')), credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// Uploaded product images
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', brand: 'AURELO', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin', adminRoutes);

// 404 + error handler (incl. multer errors)
app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
connectDB()
  .then(async () => {
    // Auto-seed an empty DB so first run (incl. in-memory dev mode) is instantly demoable.
    // Set AUTO_SEED=false in production once your real catalogue is in place.
    try {
      const Product = (await import('./src/models/Product.js')).default;
      if (process.env.AUTO_SEED !== 'false' && (await Product.countDocuments()) === 0) {
        const { seedDatabase } = await import('./src/seed.js');
        await seedDatabase();
      }
    } catch (e) { console.error('Auto-seed skipped:', e.message); }
    // Bind 0.0.0.0 explicitly: required inside containers (Cloud Run/Docker).
    app.listen(PORT, '0.0.0.0', () => console.log(`🚀 AURELO API running on 0.0.0.0:${PORT}`));
  })
  .catch(err => { console.error('Failed to start:', err); process.exit(1); });
