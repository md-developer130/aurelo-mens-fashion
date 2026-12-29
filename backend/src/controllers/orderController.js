import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { computeCouponDiscount, shippingFor, round2 } from '../utils/helpers.js';

const ADDRESS_FIELDS = ['fullName', 'phone', 'line1', 'city', 'state', 'pincode'];

/**
 * Validate cart items against the DB (price + stock) — never trust client prices.
 * Returns { items, subtotal } or throws { message, status }.
 */
async function validateItems(rawItems) {
  if (!Array.isArray(rawItems) || !rawItems.length) throw { status: 400, message: 'Your cart is empty' };
  const items = [];
  let subtotal = 0;
  for (const raw of rawItems) {
    const pid = raw.productId || raw.product?._id || raw.product;
    const product = await Product.findById(pid);
    if (!product || !product.isActive) throw { status: 400, message: `Product unavailable: ${pid}` };
    const qty = Math.max(1, Number(raw.qty) || 1);
    const size = raw.size || '';
    const sizeRow = size ? product.sizes.find(s => s.size === size) : product.sizes[0];
    if (sizeRow && sizeRow.stock < qty) throw { status: 400, message: `Only ${sizeRow.stock} left in size ${size} for "${product.name}"` };
    if (!sizeRow && product.sizes.length && product.sizes.reduce((s, x) => s + x.stock, 0) < qty)
      throw { status: 400, message: `Insufficient stock for "${product.name}"` };
    items.push({
      product: product._id, name: product.name, image: product.images?.[0] || '',
      size, color: raw.color || '', price: product.price, qty,
    });
    subtotal += product.price * qty;
  }
  return { items, subtotal: round2(subtotal) };
}

async function decrementStock(items) {
  for (const it of items) {
    const p = await Product.findById(it.product);
    if (!p) continue;
    const row = it.size ? p.sizes.find(s => s.size === it.size) : p.sizes[0];
    if (row) row.stock = Math.max(0, row.stock - it.qty);
    p.sold += it.qty;
    await p.save({ validateBeforeSave: false });
  }
}

// Create order (COD immediately; Razorpay stays Pending until payment verified)
export async function createOrder(req, res) {
  try {
    const { items: rawItems, shippingAddress, paymentMethod = 'COD', couponCode = '', notes = '' } = req.body;
    for (const f of ADDRESS_FIELDS)
      if (!String(shippingAddress?.[f] || '').trim()) return res.status(400).json({ message: `${f} is required in shipping address` });
    if (!['COD', 'RAZORPAY'].includes(paymentMethod)) return res.status(400).json({ message: 'Invalid payment method' });

    const { items, subtotal } = await validateItems(rawItems);

    let couponDiscount = 0, appliedCode = '';
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase().trim(), isActive: true });
      const now = new Date();
      if (!coupon || (coupon.expiresAt && now > coupon.expiresAt)) return res.status(400).json({ message: 'Invalid or expired coupon' });
      if (subtotal < (coupon.minOrderAmount || 0)) return res.status(400).json({ message: `Coupon ${coupon.code} needs a minimum order of ₹${coupon.minOrderAmount}` });
      couponDiscount = computeCouponDiscount(coupon, subtotal);
      appliedCode = coupon.code;
    }

    const shipping = shippingFor(subtotal - couponDiscount > 0 ? subtotal - couponDiscount : subtotal);
    const total = round2(Math.max(0, subtotal - couponDiscount) + shipping);

    const order = await Order.create({
      user: req.user._id, items, shippingAddress, paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Pending',
      status: paymentMethod === 'COD' ? 'Confirmed' : 'Pending',
      couponCode: appliedCode, couponDiscount, subtotal, shipping, total, notes,
      statusHistory: [{ status: paymentMethod === 'COD' ? 'Confirmed' : 'Pending', note: paymentMethod === 'COD' ? 'Order placed (COD)' : 'Awaiting online payment' }],
    });

    if (paymentMethod === 'COD') await decrementStock(items);
    if (appliedCode) { const c = await Coupon.findOne({ code: appliedCode }); if (c) { c.usedCount += 1; await c.save(); } }

    res.status(201).json({ order });
  } catch (e) {
    res.status(e.status || 500).json({ message: e.message || 'Failed to create order' });
  }
}

export async function getMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ orders });
}

export async function getOrderById(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (String(order.user._id) !== String(req.user._id) && req.user.role !== 'admin')
    return res.status(403).json({ message: 'Not authorized to view this order' });
  res.json({ order });
}

export async function cancelMyOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (!['Pending', 'Confirmed'].includes(order.status)) return res.status(400).json({ message: `Order cannot be cancelled in "${order.status}" state` });
  order.status = 'Cancelled';
  order.statusHistory.push({ status: 'Cancelled', note: 'Cancelled by customer' });
  await order.save();
  res.json({ order });
}

// ---- Admin ----
export async function listOrdersAdmin(req, res) {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) q.$or = [{ _id: req.query.search }, { 'shippingAddress.fullName': { $regex: req.query.search, $options: 'i' } }];
  const orders = await Order.find(q).populate('user', 'name email').sort({ createdAt: -1 }).limit(200).lean();
  res.json({ orders });
}

export async function updateOrderStatus(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  const { status, paymentStatus, note } = req.body;
  if (status) {
    order.status = status;
    order.statusHistory.push({ status, note: note || '' });
    if (status === 'Delivered') {
      order.deliveredAt = new Date();
      if (order.paymentMethod === 'COD') order.paymentStatus = 'Paid';
    }
  }
  if (paymentStatus) order.paymentStatus = paymentStatus;
  await order.save();
  res.json({ order });
}

export async function getStats(req, res) {
  const [totalProducts, totalOrders, totalUsers, paidOrders] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Order.countDocuments(),
    (await import('../models/User.js')).default.countDocuments({ role: 'customer' }),
    Order.find({ paymentStatus: 'Paid' }).select('total').lean(),
  ]);
  const revenue = paidOrders.reduce((s, o) => s + o.total, 0);
  const lowStock = await Product.find({ isActive: true }).lean({ virtuals: true });
  const lowStockList = lowStock.filter(p => (p.totalStock ?? p.sizes.reduce((s, x) => s + x.stock, 0)) <= 5)
    .map(p => ({ _id: p._id, name: p.name, stock: p.totalStock ?? p.sizes.reduce((s, x) => s + x.stock, 0) }));

  // Revenue per day — last 14 days (paid orders; COD counts once Delivered/Paid)
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    const dayOrders = await Order.find({ createdAt: { $gte: d, $lt: next }, paymentStatus: 'Paid' }).select('total').lean();
    days.push({ date: d.toISOString().slice(0, 10), revenue: round2(dayOrders.reduce((s, o) => s + o.total, 0)), orders: dayOrders.length });
  }
  const recentOrders = await Order.find().sort({ createdAt: -1 }).limit(8).populate('user', 'name email').lean();
  const topProducts = await Product.find({ isActive: true }).sort({ sold: -1 }).limit(5)
    .select('name price sold images category').lean();
  res.json({ totalProducts, totalOrders, totalUsers, revenue: round2(revenue), lowStock: lowStockList, salesByDay: days, recentOrders, topProducts });
}
