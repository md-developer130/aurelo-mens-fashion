// Bundled preview catalogue for production builds served WITHOUT a backend
// API (e.g. the GitHub Pages preview). The data mirrors backend/src/seed.js
// — the same products the API auto-seeds — so browsing works before the
// backend is deployed. As soon as VITE_API_URL points at a real API, the
// client uses that instead and this file is never consulted for responses
// the API actually serves. See client.js (STATIC_PREVIEW).
const IMG = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;
const S = (sizes, stock = 15) => sizes.map(size => ({ size, stock }));
const CLOTHING_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const JEANS_SIZES = ['30', '32', '34', '36'];

const RAW_PRODUCTS = [
  { _id: 'aur-tee-001', name: 'Milano Essential White Tee', category: 'T-Shirts', price: 1299, compareAtPrice: 1999, featured: true, rating: 4.8, numReviews: 124, sold: 340,
    description: 'Premium 240 GSM combed cotton tee with a structured drape and reinforced collar. Breathable, pre-shrunk and garment-washed for a tailored everyday fit.',
    images: [IMG('photo-1521572163474-6864f9cf17ab'), IMG('photo-1583743814966-8936f5b7be1a')], colors: [{ name: 'White', hex: '#f5f5f0' }, { name: 'Black', hex: '#111111' }, { name: 'Beige', hex: '#d9c7a7' }], sizes: S(CLOTHING_SIZES, 24), sku: 'AUR-TEE-001' },
  { _id: 'aur-tee-002', name: 'Noir Graphic Pocket Tee', category: 'T-Shirts', price: 1499, compareAtPrice: 2199, featured: false, rating: 4.6, numReviews: 86, sold: 210,
    description: 'Heavyweight black tee with a minimalist chest pocket and matte finish. Pairs effortlessly with denim, cargos or tailored trousers.',
    images: [IMG('photo-1583743814966-8936f5b7be1a'), IMG('photo-1521572163474-6864f9cf17ab')], colors: [{ name: 'Black', hex: '#111111' }, { name: 'Charcoal', hex: '#3a3a3a' }], sizes: S(CLOTHING_SIZES, 18), sku: 'AUR-TEE-002' },
  { _id: 'aur-sht-001', name: 'Oxford Classic Shirt — White', category: 'Shirts', price: 1999, compareAtPrice: 2999, featured: true, rating: 4.9, numReviews: 203, sold: 512,
    description: 'Crisp Oxford-weave cotton shirt with mother-of-pearl buttons and a sharp spread collar. Wrinkle-resistant finish keeps you sharp from desk to dinner.',
    images: [IMG('photo-1596755094514-f87e34085b2c'), IMG('photo-1602810318383-e386cc2a3ccf')], colors: [{ name: 'White', hex: '#f5f5f0' }, { name: 'Sky', hex: '#b8cfe0' }, { name: 'Beige', hex: '#d9c7a7' }], sizes: S(CLOTHING_SIZES, 20), sku: 'AUR-SHT-001' },
  { _id: 'aur-sht-002', name: 'Slim Fit Formal Shirt — Navy', category: 'Shirts', price: 2199, compareAtPrice: 3299, featured: false, rating: 4.7, numReviews: 98, sold: 187,
    description: 'Slim-fit formal shirt in deep navy stretch cotton. Tapered silhouette with a clean button-down collar — boardroom ready.',
    images: [IMG('photo-1602810318383-e386cc2a3ccf'), IMG('photo-1596755094514-f87e34085b2c')], colors: [{ name: 'Navy', hex: '#1b2a4a' }, { name: 'Black', hex: '#111111' }], sizes: S(CLOTHING_SIZES, 14), sku: 'AUR-SHT-002' },
  { _id: 'aur-jns-001', name: 'Slim Straight Indigo Jeans', category: 'Jeans', price: 2499, compareAtPrice: 3799, featured: true, rating: 4.8, numReviews: 311, sold: 640,
    description: 'Japanese-inspired indigo denim with 2% stretch for all-day comfort. Slim-straight leg, mid-rise, chain-stitched hems and antique brass hardware.',
    images: [IMG('photo-1542272604-787c3835535d'), IMG('photo-1541099641101-9ca9ac1be5e3')], colors: [{ name: 'Indigo', hex: '#2b3a5c' }, { name: 'Washed Blue', hex: '#6b88a8' }, { name: 'Black', hex: '#111111' }], sizes: S(JEANS_SIZES, 16), sku: 'AUR-JNS-001' },
  { _id: 'aur-jns-002', name: 'Vintage Wash Denim Jeans', category: 'Jeans', price: 2299, compareAtPrice: 3499, featured: false, rating: 4.5, numReviews: 74, sold: 150,
    description: 'Stone-washed vintage denim with a relaxed straight cut. Built to fade beautifully with every wear.',
    images: [IMG('photo-1541099641101-9ca9ac1be5e3'), IMG('photo-1542272604-787c3835535d')], colors: [{ name: 'Stone Wash', hex: '#7a97b3' }], sizes: S(JEANS_SIZES, 12), sku: 'AUR-JNS-002' },
  { _id: 'aur-tru-001', name: 'Tailored Chino Trousers — Beige', category: 'Trousers', price: 1999, compareAtPrice: 2899, featured: true, rating: 4.7, numReviews: 142, sold: 298,
    description: 'Tapered chino in breathable stretch twill with a clean cropped hem. The beige every wardrobe needs — from meetings to weekends.',
    images: [IMG('photo-1473966968600-fa801b869a1f'), IMG('photo-1594633312681-425c7b97ccd1')], colors: [{ name: 'Beige', hex: '#d9c7a7' }, { name: 'Black', hex: '#111111' }, { name: 'Olive', hex: '#5c5c48' }], sizes: S(JEANS_SIZES, 15), sku: 'AUR-TRU-001' },
  { _id: 'aur-tru-002', name: 'Pleated Formal Trousers — Charcoal', category: 'Trousers', price: 2399, compareAtPrice: 3599, featured: false, rating: 4.8, numReviews: 67, sold: 121,
    description: 'Single-pleat formal trousers in a fluid charcoal wool-blend. Sits perfectly with loafers and a tucked-in Oxford.',
    images: [IMG('photo-1594633312681-425c7b97ccd1'), IMG('photo-1473966968600-fa801b869a1f')], colors: [{ name: 'Charcoal', hex: '#3a3a3a' }, { name: 'Navy', hex: '#1b2a4a' }], sizes: S(JEANS_SIZES, 10), sku: 'AUR-TRU-002' },
  { _id: 'aur-jkt-001', name: 'Heritage Leather Jacket', category: 'Jackets', price: 12999, compareAtPrice: 18999, featured: true, rating: 5.0, numReviews: 58, sold: 89,
    description: 'Full-grain lambskin leather jacket, hand-finished with a quilted lining and antique-gold zips. A lifetime piece that only gets better with age.',
    images: [IMG('photo-1551028719-00167b16eac5'), IMG('photo-1591047139829-d91aecb6caea')], colors: [{ name: 'Tan Brown', hex: '#8a5a33' }, { name: 'Black', hex: '#111111' }], sizes: S(['M', 'L', 'XL'], 4), sku: 'AUR-JKT-001' },
  { _id: 'aur-jkt-002', name: 'Field Utility Jacket — Olive', category: 'Jackets', price: 4999, compareAtPrice: 7499, featured: true, rating: 4.6, numReviews: 93, sold: 176,
    description: 'Four-pocket field jacket in water-resistant cotton canvas. Rugged outside, refined inside — with horn-effect buttons and a corduroy collar.',
    images: [IMG('photo-1591047139829-d91aecb6caea'), IMG('photo-1551028719-00167b16eac5')], colors: [{ name: 'Olive', hex: '#5c5c48' }, { name: 'Black', hex: '#111111' }, { name: 'Beige', hex: '#d9c7a7' }], sizes: S(CLOTHING_SIZES, 9), sku: 'AUR-JKT-002' },
  { _id: 'aur-jkt-003', name: 'Atelier Wool Blazer', category: 'Jackets', price: 8999, compareAtPrice: 13999, featured: true, rating: 4.9, numReviews: 41, sold: 63,
    description: 'Half-canvassed blazer in Italian wool with natural shoulder padding and pick-stitched lapels. Instant polish over a tee or a shirt.',
    images: [IMG('photo-1507679799987-c73779587ccf'), IMG('photo-1492562080023-ab3db95bfbce')], colors: [{ name: 'Black', hex: '#111111' }, { name: 'Navy', hex: '#1b2a4a' }], sizes: S(['M', 'L', 'XL'], 6), sku: 'AUR-JKT-003' },
  { _id: 'aur-acc-001', name: 'Signature Gold Chronograph Watch', category: 'Accessories', price: 14999, compareAtPrice: 21999, featured: true, rating: 4.9, numReviews: 77, sold: 104,
    description: 'Brushed gold-tone chronograph with a sunray dial, sapphire glass and Italian leather strap. Presented in the AURELO signature gift box.',
    images: [IMG('photo-1523170335258-f5ed11844a49'), IMG('photo-1524805444758-089113d48a6d')], colors: [{ name: 'Gold / Brown', hex: '#c9a86a' }], sizes: S(['One Size'], 12), sku: 'AUR-ACC-001' },
  { _id: 'aur-acc-002', name: 'Aviator Sunglasses — Gold Frame', category: 'Accessories', price: 3499, compareAtPrice: 5499, featured: false, rating: 4.7, numReviews: 112, sold: 264,
    description: 'Polarised aviators with a lightweight gold-tone frame and green G-15 lenses. Full UV400 protection, timeless silhouette.',
    images: [IMG('photo-1572635196237-14b3f281503f'), IMG('photo-1511499767150-a48a237f0083')], colors: [{ name: 'Gold / Green', hex: '#c9a86a' }, { name: 'Black', hex: '#111111' }], sizes: S(['One Size'], 20), sku: 'AUR-ACC-002' },
  { _id: 'aur-acc-003', name: 'Heritage Leather Wallet', category: 'Accessories', price: 2499, compareAtPrice: 3999, featured: false, rating: 4.8, numReviews: 189, sold: 421,
    description: 'Bifold wallet in vegetable-tanned leather with RFID shielding, six card slots and a deep currency sleeve. Ages beautifully.',
    images: [IMG('photo-1627123424574-724758594e93'), IMG('photo-1553062407-98eeb64c6a62')], colors: [{ name: 'Tan', hex: '#a67c52' }, { name: 'Black', hex: '#111111' }], sizes: S(['One Size'], 25), sku: 'AUR-ACC-003' },
  { _id: 'aur-acc-004', name: 'Voyager Leather Backpack', category: 'Accessories', price: 7999, compareAtPrice: 11999, featured: false, rating: 4.8, numReviews: 64, sold: 97,
    description: 'Structured backpack in pebbled leather with a padded 15-inch laptop sleeve, brass hardware and a suede-lined interior.',
    images: [IMG('photo-1553062407-98eeb64c6a62'), IMG('photo-1627123424574-724758594e93')], colors: [{ name: 'Brown', hex: '#7a4a2b' }, { name: 'Black', hex: '#111111' }], sizes: S(['One Size'], 8), sku: 'AUR-ACC-004' },
];

const stamp = i => new Date(Date.UTC(2026, 0, i + 1)).toISOString();

export const FALLBACK_PRODUCTS = RAW_PRODUCTS.map((p, i) => ({
  ...p,
  slug: p._id,
  brand: 'AURELO',
  isActive: true,
  totalStock: p.sizes.reduce((sum, s) => sum + s.stock, 0),
  createdAt: stamp(i),
  updatedAt: stamp(i),
}));

// Same starter reviews backend/src/seed.js creates, keyed by product _id.
const FALLBACK_REVIEWS = {
  'aur-sht-001': [{ _id: 'preview-review-1', rating: 5, title: 'Perfect Oxford', comment: 'The fabric weight and stitching feel genuinely premium. Wore it all day — zero wrinkles.', userName: 'Demo Customer', verifiedPurchase: true, createdAt: stamp(15) }],
  'aur-tee-001': [{ _id: 'preview-review-2', rating: 5, title: 'Best tee I own', comment: '240 GSM makes a real difference. Structured, opaque, and the collar has not stretched after many washes.', userName: 'Demo Customer', verifiedPurchase: true, createdAt: stamp(16) }],
  'aur-jns-001': [{ _id: 'preview-review-3', rating: 4, title: 'Great jeans', comment: 'True to size, comfortable stretch. Took one star off only because I want more colours.', userName: 'Demo Customer', verifiedPurchase: true, createdAt: stamp(17) }],
};

const clone = v => JSON.parse(JSON.stringify(v));

// Mirrors backend productController.listProducts semantics.
function queryProducts(params) {
  const category = params.get('category');
  const search = (params.get('search') || '').toLowerCase();
  const featured = params.get('featured');
  const minPrice = params.get('minPrice');
  const maxPrice = params.get('maxPrice');
  const sort = params.get('sort') || 'featured';
  const page = Math.max(Number(params.get('page')) || 1, 1);
  const limit = Math.min(Math.max(Number(params.get('limit')) || 20, 1), 100);

  let list = FALLBACK_PRODUCTS.filter(p =>
    (!category || category === 'All' || p.category === category) &&
    (featured !== 'true' || p.featured) &&
    (!minPrice || p.price >= Number(minPrice)) &&
    (!maxPrice || p.price <= Number(maxPrice)) &&
    (!search || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(search)));

  const byCreatedDesc = (a, b) => b.createdAt.localeCompare(a.createdAt);
  const sorts = {
    featured: (a, b) => (Number(b.featured) - Number(a.featured)) || byCreatedDesc(a, b),
    newest: byCreatedDesc,
    'best-selling': (a, b) => b.sold - a.sold,
    'price-low': (a, b) => a.price - b.price,
    'price-high': (a, b) => b.price - a.price,
    rating: (a, b) => (b.rating - a.rating) || (b.numReviews - a.numReviews),
  };
  list = [...list].sort(sorts[sort] || sorts.featured);

  const total = list.length;
  const paged = list.slice((page - 1) * limit, page * limit);
  return { products: clone(paged), total, page, pages: Math.ceil(total / limit) };
}

function findProduct(id) {
  let key = id;
  try { key = decodeURIComponent(id); } catch { /* keep raw id */ }
  return FALLBACK_PRODUCTS.find(p => p._id === key || p.sku === key || p.slug === key) || null;
}

// Resolve a GET /api/products… path against the bundled catalogue.
// Returns the same shape as the API, or null when it is not a product read
// (or the single product id does not exist in the catalogue).
export function resolveFallbackProductGet(path) {
  const [pathname, qs = ''] = path.split('?');
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api' || parts[1] !== 'products') return null;
  if (parts.length === 2) return queryProducts(new URLSearchParams(qs));
  if (parts.length === 3) {
    const product = findProduct(parts[2]);
    if (!product) return null;
    return { product: clone(product), reviews: clone(FALLBACK_REVIEWS[product._id] || []) };
  }
  return null;
}
