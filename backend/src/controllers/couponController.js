import Coupon from '../models/Coupon.js';
import { computeCouponDiscount } from '../utils/helpers.js';

export async function validateCoupon(req, res) {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;
  const coupon = await Coupon.findOne({ code, isActive: true });
  if (!coupon) return res.status(400).json({ message: 'Invalid coupon code' });
  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) return res.status(400).json({ message: 'This coupon is not active yet' });
  if (coupon.expiresAt && now > coupon.expiresAt) return res.status(400).json({ message: 'This coupon has expired' });
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) return res.status(400).json({ message: 'Coupon usage limit reached' });
  if (subtotal < (coupon.minOrderAmount || 0)) return res.status(400).json({ message: `Minimum order of ₹${coupon.minOrderAmount} required for ${code}` });
  const discount = computeCouponDiscount(coupon, subtotal);
  res.json({ code: coupon.code, discount, description: coupon.description, minOrderAmount: coupon.minOrderAmount });
}

export async function listCoupons(req, res) { res.json({ coupons: await Coupon.find().sort({ createdAt: -1 }) }); }
export async function createCoupon(req, res) {
  try {
    const c = await Coupon.create({ ...req.body, code: String(req.body.code).toUpperCase().trim() });
    res.status(201).json({ coupon: c });
  } catch (e) { res.status(400).json({ message: e.message }); }
}
export async function updateCoupon(req, res) {
  const c = await Coupon.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Coupon not found' });
  Object.assign(c, req.body);
  if (req.body.code) c.code = String(req.body.code).toUpperCase().trim();
  await c.save();
  res.json({ coupon: c });
}
export async function deleteCoupon(req, res) {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ message: 'Coupon deleted' });
}
