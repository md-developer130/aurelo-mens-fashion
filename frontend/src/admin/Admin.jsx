import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, inr } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';
import { Seo, Spinner, imgFallback } from '../components/ui.jsx';

const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned'];
const CATEGORIES = ['T-Shirts', 'Shirts', 'Jeans', 'Trousers', 'Jackets', 'Accessories'];

export function AdminLayout() {
  const { user, logout } = useStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem('aurelo_token')) { navigate('/login?redirect=/admin'); return; }
    api.get('/api/auth/me').then(() => setChecking(false)).catch(() => navigate('/login?redirect=/admin'));
  }, []);
  if (checking) return <Spinner label="Verifying admin access…" />;
  if (user && user.role !== 'admin') return <div className="container" style={{ padding: 50 }}><div className="err">Admin access required. Logged in as {user.email}.</div><Link to="/profile" className="btn">My Account</Link></div>;
  return (
    <div className="admin-layout">
      <aside className="admin-side">
        <div style={{ padding: '4px 12px 16px' }}><span className="eyebrow">AURELO</span><div className="serif" style={{ fontSize: 24, color: '#fff' }}>Admin</div></div>
        <NavLink to="/admin" end className={({ isActive }) => isActive ? 'active' : ''}>📊 Dashboard</NavLink>
        <NavLink to="/admin/products" className={({ isActive }) => isActive ? 'active' : ''}>👕 Products</NavLink>
        <NavLink to="/admin/orders" className={({ isActive }) => isActive ? 'active' : ''}>📦 Orders</NavLink>
        <NavLink to="/admin/customers" className={({ isActive }) => isActive ? 'active' : ''}>👥 Customers</NavLink>
        <NavLink to="/admin/coupons" className={({ isActive }) => isActive ? 'active' : ''}>🎟 Coupons</NavLink>
        <Link to="/">← Storefront</Link>
        <button onClick={() => { logout(); navigate('/'); }} style={{ background: 'none', border: 'none', color: '#d8d0be', font: 'inherit', fontWeight: 700, padding: '12px 14px', cursor: 'pointer', textAlign: 'left' }}>Logout</button>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}

// ---------------- Dashboard ----------------
export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api.get('/api/orders/admin/stats'), api.get('/api/admin/sales-report').catch(() => null)])
      .then(([s, r]) => { setStats(s); setReport(r); })
      .catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);
  if (loading) return <Spinner />;
  if (error) return <div className="err">{error}</div>;
  const maxDay = Math.max(1, ...stats.salesByDay.map(d => d.revenue));
  const maxCat = Math.max(1, ...(report?.byCategory.map(c => c.amount) || [1]));
  return (
    <>
      <Seo title="Admin Dashboard" />
      <h1 style={{ fontSize: 36, margin: '0 0 4px' }}>Dashboard</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>Welcome back. Here’s how AURELO is performing.</p>
      <div className="stat-grid">
        {[
          ['Total Revenue (paid)', inr(stats.revenue)],
          ['Orders', stats.totalOrders],
          ['Products live', stats.totalProducts],
          ['Customers', stats.totalUsers],
        ].map(([l, n]) => <div key={l} className="stat-card"><div className="lbl2">{l}</div><div className="num">{n}</div></div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ marginTop: 0 }}>Revenue — last 14 days (paid orders)</h3>
          {stats.salesByDay.map(d => (
            <div key={d.date} className="bar-row">
              <span>{d.date.slice(5)}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.revenue / maxDay) * 100}%` }} /></div>
              <b style={{ textAlign: 'right' }}>{inr(d.revenue)}</b>
            </div>
          ))}
        </div>
        <div>
          <div className="card" style={{ padding: 22, marginBottom: 16 }}>
            <h3 style={{ marginTop: 0 }}>Revenue by Category</h3>
            {(report?.byCategory || []).length === 0 ? <p style={{ color: 'var(--muted)' }}>No paid orders yet — complete a Razorpay/COD-delivered order to see the split.</p> : report.byCategory.map(c => (
              <div key={c.category} className="bar-row">
                <span>{c.category}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(c.amount / maxCat) * 100}%` }} /></div>
                <b style={{ textAlign: 'right' }}>{inr(c.amount)}</b>
              </div>
            ))}
            {report && <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 10 }}>Average order value: <b style={{ color: 'var(--ink)' }}>{inr(report.averageOrderValue)}</b> · Paid orders: {report.paidOrders}</div>}
          </div>
          <div className="card" style={{ padding: 22, marginBottom: 16 }}>
            <h3 style={{ marginTop: 0 }}>🔥 Top Products</h3>
            {stats.topProducts.map(p => (
              <div key={p._id} className="order-item">
                <img src={p.images?.[0]} alt="" onError={imgFallback} />
                <div style={{ flex: 1, fontSize: 14 }}><b>{p.name}</b><div style={{ color: 'var(--muted)', fontSize: 12 }}>{p.category} · {inr(p.price)}</div></div>
                <span className="badge beige">{p.sold} sold</span>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 22 }}>
            <h3 style={{ marginTop: 0 }}>⚠ Low Stock (≤ 5)</h3>
            {stats.lowStock.length === 0 ? <p style={{ color: 'var(--muted)' }}>Everything is well stocked.</p> : stats.lowStock.map(p => (
              <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f0e9db', fontSize: 14 }}>
                <Link to={`/product/${p._id}`} style={{ fontWeight: 700 }}>{p.name}</Link><span className="stock-low">{p.stock} left</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: 22, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Recent Orders</h3>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
          <tbody>{stats.recentOrders.map(o => (
            <tr key={o._id}><td>#{String(o._id).slice(-8).toUpperCase()}</td><td>{o.user?.name}</td><td><b>{inr(o.total)}</b></td><td>{o.paymentMethod} · {o.paymentStatus}</td><td><span className={`status ${o.status.replace(/\s/g, '')}`}>{o.status}</span></td></tr>
          ))}</tbody></table></div>
      </div>
    </>
  );
}

// ---------------- Products ----------------
const blankProduct = { name: '', description: '', price: '', compareAtPrice: '', category: 'T-Shirts', sku: '', featured: false, imagesText: '', file: null, sizes: [{ size: 'M', stock: 10 }], colors: [{ name: 'Black', hex: '#111111' }] };

function ProductForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState(initial ? {
    ...initial, price: String(initial.price), compareAtPrice: initial.compareAtPrice ? String(initial.compareAtPrice) : '',
    imagesText: (initial.images || []).filter(i => i.startsWith('http')).join('\n'), file: null,
    sizes: (initial.sizes || []).map(s => ({ ...s })), colors: (initial.colors || []).map(c => ({ ...c })),
  } : blankProduct);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));

  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const fd = new FormData();
      fd.append('name', f.name); fd.append('description', f.description);
      fd.append('price', f.price); if (f.compareAtPrice) fd.append('compareAtPrice', f.compareAtPrice);
      fd.append('category', f.category); fd.append('sku', f.sku);
      fd.append('featured', String(!!f.featured));
      fd.append('sizes', JSON.stringify(f.sizes.filter(s => s.size.trim())));
      fd.append('colors', JSON.stringify(f.colors.filter(c => c.name.trim())));
      if (f.file) fd.append('image', f.file);
      else fd.append('images', f.imagesText.split('\n').map(s => s.trim()).filter(Boolean).join(','));
      if (initial) await api.put(`/api/products/${initial._id}`, fd);
      else await api.post('/api/products', fd);
      onSaved();
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 28 }}>{initial ? 'Edit Product' : 'Add Product'}</h2>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        {err && <div className="err">{err}</div>}
        <label className="lbl">Product name *</label>
        <input className="input" required value={f.name} onChange={e => set('name', e.target.value)} />
        <label className="lbl">Description *</label>
        <textarea className="input" rows={3} required value={f.description} onChange={e => set('description', e.target.value)} />
        <div className="form-2col">
          <div><label className="lbl">Price (₹) *</label><input className="input" type="number" min="1" required value={f.price} onChange={e => set('price', e.target.value)} /></div>
          <div><label className="lbl">Compare-at price (₹)</label><input className="input" type="number" min="0" value={f.compareAtPrice} onChange={e => set('compareAtPrice', e.target.value)} /></div>
        </div>
        <div className="form-2col">
          <div><label className="lbl">Category</label>
            <select className="input" value={f.category} onChange={e => set('category', e.target.value)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <div><label className="lbl">SKU</label><input className="input" value={f.sku} onChange={e => set('sku', e.target.value)} placeholder="AUR-TEE-099" /></div>
        </div>

        <label className="lbl">Upload image (optional)</label>
        <input className="input" type="file" accept="image/*" onChange={e => set('file', e.target.files?.[0] || null)} />
        <label className="lbl">…or image URLs (one per line)</label>
        <textarea className="input" rows={2} value={f.imagesText} onChange={e => set('imagesText', e.target.value)} placeholder="https://images.unsplash.com/…" />
        {f.file && <div style={{ fontSize: 13, color: 'var(--success)', marginTop: 6 }}>✓ {f.file.name} will be uploaded</div>}

        <label className="lbl">Sizes &amp; stock</label>
        {f.sizes.map((s, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input className="input" style={{ flex: 1 }} value={s.size} placeholder="Size (M / 32)" onChange={e => set('sizes', f.sizes.map((x, n) => n === i ? { ...x, size: e.target.value } : x))} />
            <input className="input" style={{ width: 110 }} type="number" min="0" value={s.stock} onChange={e => set('sizes', f.sizes.map((x, n) => n === i ? { ...x, stock: Number(e.target.value) } : x))} aria-label="Stock" />
            <button type="button" className="btn sm ghost" onClick={() => set('sizes', f.sizes.filter((_, n) => n !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="btn sm ghost" onClick={() => set('sizes', [...f.sizes, { size: '', stock: 10 }])}>+ Add size</button>

        <label className="lbl">Colours</label>
        {f.colors.map((c, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <input type="color" value={c.hex || '#111111'} onChange={e => set('colors', f.colors.map((x, n) => n === i ? { ...x, hex: e.target.value } : x))} style={{ width: 44, height: 40, padding: 2 }} />
            <input className="input" style={{ flex: 1 }} value={c.name} placeholder="Colour name" onChange={e => set('colors', f.colors.map((x, n) => n === i ? { ...x, name: e.target.value } : x))} />
            <button type="button" className="btn sm ghost" onClick={() => set('colors', f.colors.filter((_, n) => n !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="btn sm ghost" onClick={() => set('colors', [...f.colors, { name: '', hex: '#111111' }])}>+ Add colour</button>

        <label style={{ display: 'flex', gap: 9, alignItems: 'center', fontWeight: 700, marginTop: 18, cursor: 'pointer' }}>
          <input type="checkbox" checked={!!f.featured} onChange={e => set('featured', e.target.checked)} style={{ accentColor: 'var(--gold-dark)', width: 17, height: 17 }} /> Featured / bestseller
        </label>
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : (initial ? 'Save Changes' : 'Add Product')}</button>
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export function AdminProducts() {
  const { toast } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await api.get(`/api/products?limit=100&search=${encodeURIComponent(search)}`); setProducts(d.products); setError(''); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [search]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const del = async p => {
    if (!confirm(`Delete "${p.name}"? It will be removed from the store (past orders keep their history).`)) return;
    try { await api.del(`/api/products/${p._id}`); toast('Product deleted'); load(); } catch (e) { toast(e.message); }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ fontSize: 34, margin: '0 0 4px' }}>Products</h1><p style={{ color: 'var(--muted)', margin: 0 }}>{products.length} live products</p></div>
        <button className="btn" onClick={() => { setEditing(null); setShowForm(true); }}>+ Add Product</button>
      </div>
      <div style={{ margin: '18px 0' }}><input className="input" style={{ maxWidth: 360 }} placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} /></div>
      {error && <div className="err">{error}</div>}
      {loading ? <Spinner /> : (
        <div className="card tbl-wrap" style={{ padding: '6px 14px' }}>
          <table className="tbl"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th>Rating</th><th>Actions</th></tr></thead>
            <tbody>{products.map(p => {
              const stock = p.totalStock ?? (p.sizes || []).reduce((s, x) => s + x.stock, 0);
              return (
                <tr key={p._id}>
                  <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img src={p.images?.[0]} alt="" onError={imgFallback} style={{ width: 44, height: 52, objectFit: 'cover', borderRadius: 7 }} /><span><b>{p.name}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.sku} {p.featured && '· ★ featured'}</div></span></div></td>
                  <td>{p.category}</td><td><b>{inr(p.price)}</b></td>
                  <td>{stock === 0 ? <span className="stock-low">Out</span> : stock <= 5 ? <span className="stock-low">{stock} low</span> : stock}</td>
                  <td>{p.sold || 0}</td><td>{p.rating?.toFixed(1) || '—'} ({p.numReviews || 0})</td>
                  <td><div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn sm ghost" onClick={() => { setEditing(p); setShowForm(true); }}>Edit</button>
                    <button className="btn sm ghost" onClick={() => del(p)}>Delete</button>
                  </div></td>
                </tr>); })}
            </tbody></table>
          {products.length === 0 && <p style={{ padding: 20, color: 'var(--muted)' }}>No products found.</p>}
        </div>
      )}
      {showForm && <ProductForm initial={editing} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); toast('Product saved', 'success'); load(); }} />}
    </>
  );
}

// ---------------- Orders ----------------
export function AdminOrders() {
  const { toast } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await api.get(`/api/orders/admin/all${filter ? `?status=${encodeURIComponent(filter)}` : ''}`); setOrders(d.orders); setError(''); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const update = async (id, body) => {
    try { await api.put(`/api/orders/admin/${id}/status`, body); toast('Order updated', 'success'); load(); }
    catch (e) { toast(e.message); }
  };

  return (
    <>
      <h1 style={{ fontSize: 34, margin: '0 0 4px' }}>Orders</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>Update fulfilment status — customers see it instantly in My Orders.</p>
      <div style={{ margin: '16px 0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className={`chip${filter === '' ? ' active' : ''}`} onClick={() => setFilter('')}>All</button>
        {STATUSES.map(s => <button key={s} className={`chip${filter === s ? ' active' : ''}`} onClick={() => setFilter(s)}>{s}</button>)}
      </div>
      {error && <div className="err">{error}</div>}
      {loading ? <Spinner /> : (
        <div className="card tbl-wrap" style={{ padding: '6px 14px' }}>
          <table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status →</th></tr></thead>
            <tbody>{orders.map(o => (
              <tr key={o._id}>
                <td><b>#{String(o._id).slice(-8).toUpperCase()}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date(o.createdAt).toLocaleDateString('en-IN')}</div></td>
                <td>{o.user?.name}<div style={{ fontSize: 12, color: 'var(--muted)' }}>{o.user?.email}</div><div style={{ fontSize: 12, color: 'var(--muted)' }}>{o.shippingAddress.city} {o.shippingAddress.pincode}</div></td>
                <td style={{ maxWidth: 220 }}>{o.items.map(i => `${i.name} (${i.size || '—'} ×${i.qty})`).join(', ')}</td>
                <td><b>{inr(o.total)}</b>{o.couponCode && <div style={{ fontSize: 12, color: 'var(--success)' }}>{o.couponCode} −{inr(o.couponDiscount)}</div>}</td>
                <td>{o.paymentMethod}<div><span className={`status ${o.paymentStatus}`}>{o.paymentStatus}</span></div>
                  <select className="status-sel" style={{ marginTop: 6 }} value={o.paymentStatus} onChange={e => update(o._id, { paymentStatus: e.target.value })} aria-label="Payment status">
                    <option>Pending</option><option>Paid</option><option>Failed</option><option>Refunded</option>
                  </select></td>
                <td>
                  <span className={`status ${o.status.replace(/\s/g, '')}`}>{o.status}</span>
                  <select className="status-sel" style={{ marginTop: 6 }} value={o.status} onChange={e => update(o._id, { status: e.target.value })} aria-label="Order status">
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                  <div style={{ marginTop: 6 }}><Link to={`/order/${o._id}`} style={{ fontSize: 12, fontWeight: 800, color: 'var(--gold-dark)' }}>View →</Link></div>
                </td>
              </tr>
            ))}</tbody></table>
          {orders.length === 0 && <p style={{ padding: 20, color: 'var(--muted)' }}>No orders in this state yet.</p>}
        </div>
      )}
    </>
  );
}

// ---------------- Customers ----------------
export function AdminCustomers() {
  const { toast } = useStore();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => api.get('/api/admin/customers').then(d => setCustomers(d.customers)).catch(e => toast(e.message)).finally(() => setLoading(false));
  useEffect(() => {
   load();
  }, []);
  const toggle = async c => {
    try { await api.put(`/api/admin/customers/${c._id}/toggle-active`, {}); toast(c.isActive ? 'Customer disabled' : 'Customer enabled'); load(); }
    catch (e) { toast(e.message); }
  };
  return (
    <>
      <h1 style={{ fontSize: 34, margin: '0 0 4px' }}>Customers</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>{customers.length} registered customers</p>
      {loading ? <Spinner /> : (
        <div className="card tbl-wrap" style={{ padding: '6px 14px' }}>
          <table className="tbl"><thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Total Spent</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{customers.map(c => (
              <tr key={c._id}>
                <td><b>{c.name}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{c.email}</div></td>
                <td>{c.phone || '—'}</td><td>{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                <td>{c.orderCount}</td><td><b>{inr(c.totalSpent)}</b></td>
                <td><span className={`status ${c.isActive ? 'Paid' : 'Cancelled'}`}>{c.isActive ? 'Active' : 'Disabled'}</span></td>
                <td><button className="btn sm ghost" onClick={() => toggle(c)}>{c.isActive ? 'Disable' : 'Enable'}</button></td>
              </tr>
            ))}</tbody></table>
        </div>
      )}
    </>
  );
}

// ---------------- Coupons ----------------
const blankCoupon = { code: '', description: '', discountType: 'percent', discountValue: '', minOrderAmount: '', maxDiscount: '', expiresAt: '', isActive: true };
export function AdminCoupons() {
  const { toast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(blankCoupon);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const load = () => api.get('/api/admin/coupons').then(d => setCoupons(d.coupons)).catch(e => toast(e.message)).finally(() => setLoading(false));
 useEffect(() => {
  load();
}, []);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const submit = async e => {
    e.preventDefault();
    const payload = { ...form, discountValue: Number(form.discountValue), minOrderAmount: Number(form.minOrderAmount) || 0, maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined, expiresAt: form.expiresAt || undefined };
    try {
      if (editing) await api.put(`/api/admin/coupons/${editing}`, payload);
      else await api.post('/api/admin/coupons', payload);
      toast('Coupon saved', 'success'); setForm(blankCoupon); setEditing(null); load();
    } catch (err) { toast(err.message); }
  };
  const del = async id => { if (confirm('Delete this coupon?')) { await api.del(`/api/admin/coupons/${id}`); toast('Deleted'); load(); } };
  const edit = c => { setEditing(c._id); setForm({ code: c.code, description: c.description || '', discountType: c.discountType, discountValue: String(c.discountValue), minOrderAmount: String(c.minOrderAmount || ''), maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '', expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '', isActive: c.isActive }); };

  return (
    <>
      <h1 style={{ fontSize: 34, margin: '0 0 4px' }}>Coupons</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>Create codes your customers actually use — they’re validated server-side at checkout.</p>
      <form className="card" style={{ padding: 22, marginBottom: 18 }} onSubmit={submit}>
        <h3 style={{ marginTop: 0 }}>{editing ? 'Edit Coupon' : 'New Coupon'}</h3>
        <div className="form-2col">
          <div><label className="lbl">Code *</label><input className="input" required style={{ textTransform: 'uppercase' }} value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="WELCOME10" /></div>
          <div><label className="lbl">Description</label><input className="input" value={form.description} onChange={e => set('description', e.target.value)} /></div>
        </div>
        <div className="form-2col">
          <div><label className="lbl">Type</label><select className="input" value={form.discountType} onChange={e => set('discountType', e.target.value)}><option value="percent">Percent %</option><option value="flat">Flat ₹</option></select></div>
          <div><label className="lbl">Value *</label><input className="input" type="number" min="1" required value={form.discountValue} onChange={e => set('discountValue', e.target.value)} /></div>
        </div>
        <div className="form-2col">
          <div><label className="lbl">Min order (₹)</label><input className="input" type="number" min="0" value={form.minOrderAmount} onChange={e => set('minOrderAmount', e.target.value)} /></div>
          <div><label className="lbl">Max discount (₹, % only)</label><input className="input" type="number" min="0" value={form.maxDiscount} onChange={e => set('maxDiscount', e.target.value)} /></div>
        </div>
        <div className="form-2col">
          <div><label className="lbl">Expires</label><input className="input" type="date" value={form.expiresAt} onChange={e => set('expiresAt', e.target.value)} /></div>
          <div><label className="lbl">Active</label><select className="input" value={String(form.isActive)} onChange={e => set('isActive', e.target.value === 'true')}><option value="true">Active</option><option value="false">Paused</option></select></div>
        </div>
        <button className="btn" style={{ marginTop: 16 }}>{editing ? 'Save Coupon' : 'Create Coupon'}</button>
        {editing && <button type="button" className="btn ghost" style={{ marginLeft: 8 }} onClick={() => { setEditing(null); setForm(blankCoupon); }}>Cancel</button>}
      </form>
      {loading ? <Spinner /> : (
        <div className="card tbl-wrap" style={{ padding: '6px 14px' }}>
          <table className="tbl"><thead><tr><th>Code</th><th>Offer</th><th>Min Order</th><th>Used</th><th>Expires</th><th>Active</th><th>Actions</th></tr></thead>
            <tbody>{coupons.map(c => (
              <tr key={c._id}>
                <td><b>{c.code}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{c.description}</div></td>
                <td>{c.discountType === 'percent' ? `${c.discountValue}%${c.maxDiscount ? ` up to ${inr(c.maxDiscount)}` : ''}` : `${inr(c.discountValue)} flat`}</td>
                <td>{inr(c.minOrderAmount || 0)}</td><td>{c.usedCount}</td>
                <td>{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'Never'}</td>
                <td><span className={`status ${c.isActive ? 'Paid' : 'Cancelled'}`}>{c.isActive ? 'Live' : 'Paused'}</span></td>
                <td><div style={{ display: 'flex', gap: 6 }}><button className="btn sm ghost" onClick={() => edit(c)}>Edit</button><button className="btn sm ghost" onClick={() => del(c._id)}>Delete</button></div></td>
              </tr>
            ))}</tbody></table>
        </div>
      )}
    </>
  );
}
