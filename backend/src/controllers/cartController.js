import Cart from '../models/Cart.js';

async function getOrCreate(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}
async function populated(cart) {
  await cart.populate({ path: 'items.product', select: 'name price images category sizes colors' });
  const items = cart.items.filter(i => i.product).map(i => ({
    _id: i._id, product: i.product, size: i.size, color: i.color, qty: i.qty,
  }));
  const total = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  return { cart: { _id: cart._id, user: cart.user, items }, total: Math.round(total * 100) / 100, count: items.reduce((s, i) => s + i.qty, 0) };
}

export async function getCart(req, res) { res.json(await populated(await getOrCreate(req.user._id))); }

export async function addItem(req, res) {
  const { productId, size = '', color = '', qty = 1 } = req.body;
  if (!productId) return res.status(400).json({ message: 'productId is required' });
  const cart = await getOrCreate(req.user._id);
  const existing = cart.items.find(i => String(i.product) === String(productId) && i.size === size && i.color === color);
  if (existing) existing.qty += Math.max(1, Number(qty) || 1);
  else cart.items.push({ product: productId, size, color, qty: Math.max(1, Number(qty) || 1) });
  await cart.save();
  res.json(await populated(cart));
}

export async function updateItem(req, res) {
  const cart = await getOrCreate(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) return res.status(404).json({ message: 'Cart item not found' });
  item.qty = Math.max(1, Number(req.body.qty) || 1);
  await cart.save();
  res.json(await populated(cart));
}

export async function removeItem(req, res) {
  const cart = await getOrCreate(req.user._id);
  cart.items = cart.items.filter(i => String(i._id) !== req.params.itemId);
  await cart.save();
  res.json(await populated(cart));
}

export async function clearCart(req, res) {
  const cart = await getOrCreate(req.user._id);
  cart.items = [];
  await cart.save();
  res.json(await populated(cart));
}

// Merge guest (localStorage) cart into DB cart on login
export async function syncCart(req, res) {
  const incoming = req.body.items || [];
  const cart = await getOrCreate(req.user._id);
  for (const inc of incoming) {
    if (!inc.productId) continue;
    const ex = cart.items.find(i => String(i.product) === String(inc.productId) && i.size === (inc.size || '') && i.color === (inc.color || ''));
    if (ex) ex.qty += Number(inc.qty) || 1;
    else cart.items.push({ product: inc.productId, size: inc.size || '', color: inc.color || '', qty: Number(inc.qty) || 1 });
  }
  await cart.save();
  res.json(await populated(cart));
}
