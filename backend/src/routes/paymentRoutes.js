import { Router } from 'express';
import * as c from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';
const r = Router();
r.get('/config', c.paymentConfig);
r.post('/create-order', protect, c.createPaymentOrder);
r.post('/verify', protect, c.verifyPayment);
export default r;
