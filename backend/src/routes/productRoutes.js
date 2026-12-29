import { Router } from 'express';
import * as c from '../controllers/productController.js';
import { protect, adminOnly, optionalAuth } from '../middleware/auth.js';
import { uploadProductImage } from '../middleware/upload.js';

const r = Router();
r.get('/', c.listProducts);
r.get('/:id', optionalAuth, c.getProduct);
r.post('/:id/reviews', protect, c.createReview);
r.delete('/:id/reviews/:reviewId', protect, c.deleteReview);
// Admin CRUD (supports multipart image upload or JSON body)
r.post('/', protect, adminOnly, uploadProductImage, c.createProduct);
r.put('/:id', protect, adminOnly, uploadProductImage, c.updateProduct);
r.delete('/:id', protect, adminOnly, c.deleteProduct);
export default r;
