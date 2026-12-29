import { Router } from 'express';
import { validateCoupon } from '../controllers/couponController.js';
import { protect } from '../middleware/auth.js';
const r = Router();
r.post('/validate', protect, validateCoupon);
export default r;
