import crypto from 'crypto';
import Razorpay from 'razorpay';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

export function razorpayConfigured() {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  return !!(id && secret && !/your_|placeholder|xxxx/i.test(id + secret));
}
function client() {
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
}

/**
 * Create a Razorpay order for an existing DB order (amount taken from DB total, never the client).
 * POST /api/payments/create-order { orderId }
 */
export async function createPaymentOrder(req, res) {
  if (!razorpayConfigured())
    return res.status(503).json({ message: 'Online payments are not configured yet. Add Razorpay TEST keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) to backend/.env — or choose Cash on Delivery.', code: 'PAYMENTS_NOT_CONFIGURED' });

  const order = await Order.findOne({ _id: req.body.orderId, user: req.user._id });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.paymentStatus === 'Paid') return res.status(400).json({ message: 'Order is already paid' });
  const amountPaise = Math.round(order.total * 100);
  if (amountPaise < 100) return res.status(400).json({ message: 'Order amount must be at least ₹1 (100 paise) for online payment' });

  try {
    const rp = await client().orders.create({
      amount: Math.round(order.total * 100), // paise
      currency: 'INR',
      receipt: `order_${String(order._id).slice(-8)}`,
      notes: { orderId: String(order._id), userId: String(req.user._id) },
    });
    order.razorpayOrderId = rp.id;
    await order.save();
    res.json({ razorpayOrderId: rp.id, amount: rp.amount, currency: rp.currency, keyId: process.env.RAZORPAY_KEY_ID, orderId: String(order._id) });
  } catch (e) {
    console.error('Razorpay create order failed:', e.message);
    if (e.statusCode === 401)
      return res.status(401).json({ message: 'Razorpay authentication failed — check RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in backend/.env' });
    res.status(500).json({ message: 'Could not initiate payment with Razorpay. Please try again or use COD.' });
  }
}

/**
 * Verify Razorpay signature server-side (HMAC-SHA256). Only then mark Paid + decrement stock.
 * POST /api/payments/verify { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }
 */
export async function verifyPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId)
    return res.status(400).json({ message: 'Missing payment details' });

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const generatedBuf = Buffer.from(expected, 'utf8');
  const givenBuf = Buffer.from(String(razorpay_signature), 'utf8');
  const ok = generatedBuf.length === givenBuf.length && crypto.timingSafeEqual(generatedBuf, givenBuf);
  if (!ok) return res.status(400).json({ message: 'Payment signature verification failed' });

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.razorpayOrderId && order.razorpayOrderId !== razorpay_order_id)
    return res.status(400).json({ message: 'Razorpay order mismatch' });
  if (order.paymentStatus === 'Paid') return res.json({ order, message: 'Payment already verified' });

  order.paymentStatus = 'Paid';
  order.razorpayPaymentId = razorpay_payment_id;
  order.razorpayOrderId = razorpay_order_id;
  order.status = 'Confirmed';
  order.statusHistory.push({ status: 'Confirmed', note: `Paid via Razorpay (${razorpay_payment_id})` });
  await order.save();

  for (const it of order.items) {
    const p = await Product.findById(it.product);
    if (!p) continue;
    const row = it.size ? p.sizes.find(s => s.size === it.size) : p.sizes[0];
    if (row) row.stock = Math.max(0, row.stock - it.qty);
    p.sold += it.qty;
    await p.save({ validateBeforeSave: false });
  }
  res.json({ order, message: 'Payment verified successfully' });
}

export async function paymentConfig(req, res) {
  res.json({ onlinePaymentsEnabled: razorpayConfigured(), keyId: razorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null });
}
