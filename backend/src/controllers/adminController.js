import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

export async function listCustomers(req, res) {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean();
  const data = await Promise.all(customers.map(async u => ({
    ...u, password: undefined,
    orderCount: await Order.countDocuments({ user: u._id }),
    totalSpent: (await Order.find({ user: u._id, paymentStatus: 'Paid' }).select('total').lean()).reduce((s, o) => s + o.total, 0),
  })));
  res.json({ customers: data });
}

export async function toggleCustomerActive(req, res) {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Customer not found' });
  u.isActive = !u.isActive;
  await u.save();
  res.json({ user: u.toPublic() });
}

export async function salesReport(req, res) {
  const orders = await Order.find({ paymentStatus: 'Paid' }).sort({ createdAt: -1 }).lean();
  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const byCategory = {};
  for (const o of orders) for (const it of o.items) {
    const p = await Product.findById(it.product).select('category').lean().catch(() => null);
    const cat = p?.category || 'Unknown';
    byCategory[cat] = (byCategory[cat] || 0) + it.price * it.qty;
  }
  res.json({
    totalRevenue: Math.round(revenue * 100) / 100,
    paidOrders: orders.length,
    averageOrderValue: orders.length ? Math.round((revenue / orders.length) * 100) / 100 : 0,
    byCategory: Object.entries(byCategory).map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 })),
    recentPaid: orders.slice(0, 20),
  });
}
