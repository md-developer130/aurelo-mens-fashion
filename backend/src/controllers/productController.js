import Product from '../models/Product.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';

const SORTS = {
  featured: { featured: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  'price-low': { price: 1 },
  'price-high': { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  'best-selling': { sold: -1 },
};

export async function listProducts(req, res) {
  const { category, search, sort = 'featured', minPrice, maxPrice, featured, page = 1, limit = 20 } = req.query;
  const q = { isActive: true };
  if (category && category !== 'All') q.category = category;
  if (featured === 'true') q.featured = true;
  if (minPrice || maxPrice) {
    q.price = {};
    if (minPrice) q.price.$gte = Number(minPrice);
    if (maxPrice) q.price.$lte = Number(maxPrice);
  }
  if (search) q.$or = [
    { name: { $regex: search, $options: 'i' } },
    { description: { $regex: search, $options: 'i' } },
    { category: { $regex: search, $options: 'i' } },
  ];
  const lim = Math.min(Number(limit) || 20, 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * lim;
  const [products, total] = await Promise.all([
    Product.find(q).sort(SORTS[sort] || SORTS.featured).skip(skip).limit(lim).lean({ virtuals: true }),
    Product.countDocuments(q),
  ]);
  res.json({ products, total, page: Number(page) || 1, pages: Math.ceil(total / lim) });
}

export async function getProduct(req, res) {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Product not found' });
  const reviews = await Review.find({ product: p._id }).sort({ createdAt: -1 }).lean();
  res.json({ product: p, reviews });
}

export async function createProduct(req, res) {
  try {
    const body = { ...req.body };
    // multipart (image upload) sends JSON fields as strings
    for (const k of ['colors', 'sizes']) if (typeof body[k] === 'string') { try { body[k] = JSON.parse(body[k]); } catch { body[k] = []; } }
    for (const k of ['price', 'compareAtPrice']) if (body[k] !== undefined && body[k] !== '') body[k] = Number(body[k]);
    if (typeof body.featured === 'string') body.featured = body.featured === 'true';
    if (req.file) body.images = [`/uploads/${req.file.filename}`];
    else if (typeof body.images === 'string') body.images = body.images.split(',').map(s => s.trim()).filter(Boolean);
    if (!body.sizes?.length) body.sizes = [{ size: 'M', stock: 10 }];
    if (!body.colors?.length) body.colors = [{ name: 'Black', hex: '#111111' }];
    const product = await Product.create(body);
    res.status(201).json({ product });
  } catch (e) { res.status(400).json({ message: e.message }); }
}

export async function updateProduct(req, res) {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Product not found' });
  const b = { ...req.body };
  for (const k of ['colors', 'sizes']) if (typeof b[k] === 'string') { try { b[k] = JSON.parse(b[k]); } catch {} }
  for (const k of ['price', 'compareAtPrice']) if (b[k] !== undefined && b[k] !== '') b[k] = Number(b[k]);
  if (typeof b.featured === 'string') b.featured = b.featured === 'true';
  if (req.file) b.images = [`/uploads/${req.file.filename}`, ...(p.images || [])];
  else if (typeof b.images === 'string') b.images = b.images.split(',').map(s => s.trim()).filter(Boolean);
  Object.assign(p, b);
  await p.save();
  res.json({ product: p });
}

export async function deleteProduct(req, res) {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Product not found' });
  p.isActive = false; // soft delete — preserves order history
  await p.save();
  res.json({ message: 'Product deleted' });
}

// ---- Reviews ----
export async function createReview(req, res) {
  const { rating, title, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be 1–5' });
  if (!comment?.trim()) return res.status(400).json({ message: 'Please write a review' });
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  const verified = await Order.exists({ user: req.user._id, status: 'Delivered', 'items.product': product._id });
  try {
    const review = await Review.create({
      product: product._id, user: req.user._id, userName: req.user.name,
      rating: Number(rating), title: title || '', comment: comment.trim(), verifiedPurchase: !!verified,
    });
    const reviews = await Review.find({ product: product._id });
    product.rating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    product.numReviews = reviews.length;
    await product.save({ validateBeforeSave: false });
    res.status(201).json({ review, product });
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ message: 'You have already reviewed this product' });
    res.status(400).json({ message: e.message });
  }
}
export async function deleteReview(req, res) {
  const review = await Review.findOne({ _id: req.params.reviewId, product: req.params.id });
  if (!review) return res.status(404).json({ message: 'Review not found' });
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin')
    return res.status(403).json({ message: 'You can only delete your own review' });
  await review.deleteOne();
  const reviews = await Review.find({ product: req.params.id });
  const product = await Product.findById(req.params.id);
  if (product) {
    product.rating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    product.numReviews = reviews.length;
    await product.save({ validateBeforeSave: false });
  }
  res.json({ message: 'Review deleted' });
}
