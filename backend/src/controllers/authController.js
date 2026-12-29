import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';

function fail(res, status, message) { return res.status(status).json({ message }); }

export async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return fail(res, 400, errors.array()[0].msg);
  const { name, email, password, phone } = req.body;
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return fail(res, 400, 'An account with this email already exists. Please login.');
  const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password, phone: phone || '' });
  user.lastLoginAt = new Date(); await user.save({ validateBeforeSave: false });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
}

export async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return fail(res, 400, errors.array()[0].msg);
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) return fail(res, 401, 'Invalid email or password');
  if (!user.isActive) return fail(res, 403, 'This account has been disabled. Contact support.');
  user.lastLoginAt = new Date(); await user.save({ validateBeforeSave: false });
  const pub = user.toPublic();
  res.json({ token: signToken(user), user: pub });
}

export async function me(req, res) { res.json({ user: req.user.toPublic() }); }

export async function updateProfile(req, res) {
  const { name, phone } = req.body;
  if (name !== undefined) req.user.name = String(name).trim();
  if (phone !== undefined) req.user.phone = String(phone).trim();
  await req.user.save();
  res.json({ user: req.user.toPublic() });
}

// ---- Addresses ----
export async function addAddress(req, res) {
  const a = req.body;
  const required = ['fullName', 'phone', 'line1', 'city', 'state', 'pincode'];
  for (const f of required) if (!String(a[f] || '').trim()) return fail(res, 400, `${f} is required`);
  req.user.addresses.push(a);
  await req.user.save();
  res.status(201).json({ user: req.user.toPublic() });
}
export async function updateAddress(req, res) {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) return fail(res, 404, 'Address not found');
  Object.assign(addr, req.body);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
}
export async function deleteAddress(req, res) {
  req.user.addresses = req.user.addresses.filter(a => String(a._id) !== req.params.id);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
}

// ---- Wishlist (DB-backed for logged-in users) ----
export async function toggleWishlist(req, res) {
  const id = req.body.productId;
  const has = req.user.wishlist.some(x => String(x) === String(id));
  req.user.wishlist = has
    ? req.user.wishlist.filter(x => String(x) !== String(id))
    : [...req.user.wishlist, id];
  await req.user.save();
  await req.user.populate('wishlist');
  res.json({ wishlist: req.user.wishlist });
}
export async function getWishlist(req, res) {
  await req.user.populate('wishlist');
  res.json({ wishlist: req.user.wishlist });
}
