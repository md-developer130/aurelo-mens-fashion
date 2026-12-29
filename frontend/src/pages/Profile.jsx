import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, inr } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';
import { Seo, Spinner, EmptyState, imgFallback } from '../components/ui.jsx';

const TABS = [['orders', 'My Orders'], ['addresses', 'Addresses'], ['account', 'Account']];
const emptyAddr = { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' };

export default function Profile() {
  const { user, setUser, refreshUser, toast, logout } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addrForm, setAddrForm] = useState(emptyAddr);
  const [editingAddr, setEditingAddr] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });

  useEffect(() => {
    if (!user) { navigate('/login?redirect=/profile'); return; }
    refreshUser();
    api.get('/api/orders/mine').then(d => setOrders(d.orders)).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { if (user) setProfileForm({ name: user.name || '', phone: user.phone || '' }); }, [user]);

  if (!user) return <div style={{ padding: 60 }}><Spinner label="Redirecting to login…" /></div>;

  const saveAddress = async e => {
    e.preventDefault();
    try {
      const endpoint = editingAddr ? `/api/auth/addresses/${addrForm._id}` : '/api/auth/addresses';
      const method = editingAddr ? 'put' : 'post';
      const { user: u } = await api[method](endpoint, addrForm);
      setUser(u); localStorage.setItem('aurelo_user', JSON.stringify(u));
      setAddrForm(emptyAddr); setEditingAddr(false);
      toast('Address saved', 'success');
    } catch (err) { toast(err.message); }
  };
  const deleteAddress = async id => {
    try { const { user: u } = await api.del(`/api/auth/addresses/${id}`); setUser(u); localStorage.setItem('aurelo_user', JSON.stringify(u)); toast('Address deleted'); }
    catch (err) { toast(err.message); }
  };
  const saveProfile = async e => {
    e.preventDefault();
    try { const { user: u } = await api.put('/api/auth/profile', profileForm); setUser(u); localStorage.setItem('aurelo_user', JSON.stringify(u)); toast('Profile updated', 'success'); }
    catch (err) { toast(err.message); }
  };
  const cancelOrder = async id => {
    if (!confirm('Cancel this order?')) return;
    try { const { order } = await api.post(`/api/orders/${id}/cancel`, {}); setOrders(os => os.map(o => o._id === id ? order : o)); toast('Order cancelled'); }
    catch (err) { toast(err.message); }
  };
  const setA = (k, v) => setAddrForm(f => ({ ...f, [k]: v }));

  return (
    <div className="container" style={{ padding: '36px 20px 70px' }}>
      <Seo title="My Account" />
      <span className="eyebrow">Hello, {user.name.split(' ')[0]}</span>
      <h1 style={{ fontSize: 'clamp(30px,4vw,44px)', margin: '8px 0 24px' }}>My Account</h1>
      <div className="profile-grid">
        <aside className="card" style={{ padding: 12 }}>
          {TABS.map(([k, l]) => <button key={k} className={`side-link${tab === k ? ' active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
          <button className="side-link" onClick={() => { logout(); navigate('/'); }}>Logout</button>
          <div style={{ padding: '14px', fontSize: 13, color: 'var(--muted)', lineHeight: 1.7, borderTop: '1px solid var(--line)', marginTop: 8 }}>
            <b style={{ color: 'var(--ink)' }}>{user.email}</b><br />{user.role === 'admin' ? 'Administrator' : 'Customer'} since {new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
          </div>
        </aside>

        <div>
          {error && <div className="err">{error}</div>}
          {tab === 'orders' && (loading ? <Spinner /> : orders.length === 0 ? (
            <EmptyState icon="📦" title="No orders yet" text="When you place an order, tracking and history will appear here." action={<Link to="/shop" className="btn">Start Shopping</Link>} />
          ) : orders.map(o => (
            <div key={o._id} className="card order-card">
              <div className="order-head">
                <div>
                  <b>Order #{String(o._id).slice(-8).toUpperCase()}</b>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date(o.createdAt).toLocaleString('en-IN')}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`status ${o.status.replace(/\s/g, '')}`}>{o.status}</span>
                  <span className={`status ${o.paymentStatus}`}>{o.paymentMethod === 'COD' ? `COD · ${o.paymentStatus}` : o.paymentStatus}</span>
                </div>
              </div>
              {o.items.map((it, n) => (
                <div key={n} className="order-item">
                  <img src={it.image} alt="" onError={imgFallback} />
                  <div style={{ flex: 1, fontSize: 14 }}><b>{it.name}</b><div style={{ color: 'var(--muted)', fontSize: 12 }}>{it.size} · {it.color} · ×{it.qty}</div></div>
                  <b>{inr(it.price * it.qty)}</b>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 10, fontSize: 14 }}>
                <span style={{ color: 'var(--muted)' }}>Ship to: {o.shippingAddress.fullName}, {o.shippingAddress.city} {o.shippingAddress.pincode}</span>
                <b>Total {inr(o.total)}</b>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <Link to={`/order/${o._id}`} className="btn sm ghost">View Details</Link>
                {['Pending', 'Confirmed'].includes(o.status) && <button className="btn sm ghost" onClick={() => cancelOrder(o._id)}>Cancel Order</button>}
              </div>
            </div>
          )))}

          {tab === 'addresses' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 14, marginBottom: 20 }}>
                {(user.addresses || []).map(a => (
                  <div key={a._id} className="card" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{a.label}</b><span className="badge beige">{a.city}</span></div>
                    <p style={{ fontSize: 14, color: '#5b5445', lineHeight: 1.6 }}>
                      {a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} — {a.pincode}<br />📞 {a.phone}
                    </p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn sm ghost" onClick={() => { setAddrForm(a); setEditingAddr(true); window.scrollTo({ top: 400, behavior: 'smooth' }); }}>Edit</button>
                      <button className="btn sm ghost" onClick={() => deleteAddress(a._id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
              <form className="card" style={{ padding: 22 }} onSubmit={saveAddress}>
                <h3 style={{ marginTop: 0, fontSize: 24 }}>{editingAddr ? 'Edit Address' : 'Add New Address'}</h3>
                <div className="form-2col">
                  <div><label className="lbl">Label</label><select className="input" value={addrForm.label} onChange={e => setA('label', e.target.value)}><option>Home</option><option>Work</option><option>Other</option></select></div>
                  <div><label className="lbl">Full name *</label><input className="input" required value={addrForm.fullName} onChange={e => setA('fullName', e.target.value)} /></div>
                </div>
                <div className="form-2col">
                  <div><label className="lbl">Phone *</label><input className="input" required value={addrForm.phone} onChange={e => setA('phone', e.target.value)} /></div>
                  <div><label className="lbl">PIN code *</label><input className="input" required maxLength={6} value={addrForm.pincode} onChange={e => setA('pincode', e.target.value)} /></div>
                </div>
                <label className="lbl">Address line 1 *</label><input className="input" required value={addrForm.line1} onChange={e => setA('line1', e.target.value)} />
                <label className="lbl">Address line 2</label><input className="input" value={addrForm.line2 || ''} onChange={e => setA('line2', e.target.value)} />
                <div className="form-2col">
                  <div><label className="lbl">City *</label><input className="input" required value={addrForm.city} onChange={e => setA('city', e.target.value)} /></div>
                  <div><label className="lbl">State *</label><input className="input" required value={addrForm.state} onChange={e => setA('state', e.target.value)} /></div>
                </div>
                <button className="btn" style={{ marginTop: 18 }}>{editingAddr ? 'Update Address' : 'Save Address'}</button>
                {editingAddr && <button type="button" className="btn ghost" style={{ marginLeft: 8 }} onClick={() => { setEditingAddr(false); setAddrForm(emptyAddr); }}>Cancel</button>}
              </form>
            </>
          )}

          {tab === 'account' && (
            <form className="card" style={{ padding: 24 }} onSubmit={saveProfile}>
              <h3 style={{ marginTop: 0, fontSize: 24 }}>Account Details</h3>
              <label className="lbl">Full name</label>
              <input className="input" value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} />
              <label className="lbl">Phone</label>
              <input className="input" value={profileForm.phone} onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))} />
              <label className="lbl">Email (cannot be changed)</label>
              <input className="input" value={user.email} disabled />
              <button className="btn" style={{ marginTop: 18 }}>Save Changes</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
