import { Router } from 'express';
import { body } from 'express-validator';
import * as c from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const r = Router();
r.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').optional().isLength({ min: 10, max: 15 }).withMessage('Enter a valid phone number'),
], c.register);
r.post('/login', [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
], c.login);
r.get('/me', protect, c.me);
r.put('/profile', protect, c.updateProfile);
r.post('/addresses', protect, c.addAddress);
r.put('/addresses/:id', protect, c.updateAddress);
r.delete('/addresses/:id', protect, c.deleteAddress);
r.post('/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Valid email required' });
  console.log(`✉️ Newsletter signup: ${email}`);
  res.json({ message: 'Subscribed' });
});
r.get('/wishlist', protect, c.getWishlist);
r.post('/wishlist/toggle', protect, c.toggleWishlist);
export default r;
