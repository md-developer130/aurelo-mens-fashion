import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, inr } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';
import { Seo, imgFallback } from '../components/ui.jsx';
import { shippingFor } from './Cart.jsx';

const emptyAddr = { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India' };

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load Razorpay checkout. Check your connection.'));
    document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { user, cartItems, subtotal, clearCart, refreshUser, toast } = useStore();
  const navigate = useNavigate();
  const [addr, setAddr] = useState(emptyAddr);
  const [useSaved, setUseSaved] = useState('');
  const [payment, setPayment] = useState('COD');
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponErr, setCouponErr] = useState('');
  const [applying, setApplying] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [onlineEnabled, setOnlineEnabled] = useState(null);
  const [notes, setNotes] = useState('');

  useEffect(() => { refreshUser(); api.get('/api/payments/config').then(c => { setOnlineEnabled(c.onlinePaymentsEnabled); if (!c.onlinePaymentsEnabled && payment === 'RAZORPAY') setPayment('COD'); }).catch(() => setOnlineEnabled(false)); }, []);
  useEffect(() => {
    if (user?.addresses?.length && !useSaved) { const a = user.addresses[0]; setUseSaved(String(a._id)); setAddr(a); }
  }, [user]);

  const discount = coupon?.discount || 0;
  const shipping = useMemo(() => shippingFor(Math.max(0, subtotal - discount)), [subtotal, discount]);
  const total = Math.max(0, subtotal - discount) + shipping;

  if (!user) return <div className="container" style={{ padding: 50 }}><div className="err">Please login to checkout. <Link to="/login?redirect=/checkout" style={{ textDecoration: 'underline' }}>Login →</Link></div></div>;
  if (!cartItems.length) return <div className="container" style={{ padding: 50 }}><div className="card" style={{ padding: 30, textAlign: 'center' }}><h2>Your bag is empty</h2><Link to="/shop" className="btn">Shop now</Link></div></div>;

  const set = (k, v) => setAddr(a => ({ ...a, [k]: v }));

  const applyCoupon = async () => {
    setCouponErr(''); setApplying(true);
    try {
      const r = await api.post('/api/coupons/validate', { code: couponCode.trim(), subtotal });
      setCoupon(r); toast(`Coupon applied — saved ${inr(r.discount)}`, 'success');
    } catch (e) { setCoupon(null); setCouponErr(e.message); }
    finally { setApplying(false); }
  };

  const validateAddr = () => {
    if (!addr.fullName.trim()) return 'Full name is required';
    if (!/^[6-9]\d{9}$/.test(addr.phone.replace(/\D/g, '').slice(-10))) return 'Enter a valid 10-digit Indian mobile number';
    if (!addr.line1.trim()) return 'Address line 1 is required';
    if (!addr.city.trim()) return 'City is required';
    if (!addr.state.trim()) return 'State is required';
    if (!/^\d{6}$/.test(addr.pincode.trim())) return 'Enter a valid 6-digit PIN code';
    return '';
  };

  const payloadItems = () => cartItems.map(i => ({ productId: i.productId, size: i.size, color: i.color, qty: i.qty }));
  const cleanAddr = { fullName: addr.fullName, phone: addr.phone, line1: addr.line1, line2: addr.line2 || '', city: addr.city, state: addr.state, pincode: addr.pincode, country: addr.country || 'India' };

  const placeOrder = async () => {
    setError('');
    const v = validateAddr();
    if (v) { setError(v); return; }
    setPlacing(true);
    try {
      if (payment === 'RAZORPAY') {
        // 1) Create order on backend (prices re-validated server-side)
        const { order } = await api.post('/api/orders', { items: payloadItems(), shippingAddress: cleanAddr, paymentMethod: 'RAZORPAY', couponCode: coupon?.code || '', notes });
        // 2) Create Razorpay order on backend
        let rp;
        try { rp = await api.post('/api/payments/create-order', { orderId: order._id }); }
        catch (e) {
          if (e.data?.code === 'PAYMENTS_NOT_CONFIGURED') { setError(e.message); navigate(`/order/${order._id}`); return; }
          throw e;
        }
        // 3) Open Razorpay checkout (UPI / cards / netbanking / wallets)
        await loadRazorpay();
        const rzp = new window.Razorpay({
          key: rp.keyId,
          amount: rp.amount,
          currency: rp.currency,
          name: 'AURELO',
          description: `Order ${order._id.slice(-6).toUpperCase()} · ${inr(order.total)}`,
          order_id: rp.razorpayOrderId,
          prefill: { name: user.name, email: user.email, contact: addr.phone },
          theme: { color: '#0a0a0a' },
          modal: { ondismiss: () => { setPlacing(false); toast('Payment cancelled — order saved as Pending. Pay anytime from My Orders.'); navigate(`/order/${order._id}`); } },
          handler: async (resp) => {
            try {
              // 4) Verify signature on backend — only then is it Paid
              await api.post('/api/payments/verify', { razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature, orderId: order._id });
              clearCart();
              navigate(`/order/${order._id}?paid=1`);
            } catch (e) { setError(`Payment verification failed: ${e.message}. If money was deducted, it will auto-refund — contact support.`); setPlacing(false); }
          },
        });
        rzp.on('payment.failed', (resp) => {
          setPlacing(false);
          const reason = resp?.error?.description || resp?.error?.reason || 'Payment failed';
          setError(`${reason}. No money was captured — please retry or choose Cash on Delivery.`);
          toast(`Payment failed: ${reason}`);
        });
        rzp.open();
        return; // placing reset by modal/handler
      }

      // COD
      const { order } = await api.post('/api/orders', { items: payloadItems(), shippingAddress: cleanAddr, paymentMethod: 'COD', couponCode: coupon?.code || '', notes });
      clearCart();
      navigate(`/order/${order._id}?cod=1`);
    } catch (e) { setError(e.message); }
    finally { setPlacing(false); }
  };

  return (
    <div className="container" style={{ padding: '36px 20px 70px' }}>
      <Seo title="Checkout" />
      <span className="eyebrow">Almost Yours</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,48px)', margin: '8px 0 24px' }}>Checkout</h1>
      {error && <div className="err" role="alert">{error}</div>}

      <div className="cart-layout">
        <div>
          <section className="card" style={{ padding: 24, marginBottom: 18 }}>
            <h3 style={{ marginTop: 0, fontSize: 24 }}>1 · Shipping Address</h3>
            {user.addresses?.length > 0 && (
              <>
                <label className="lbl">Saved addresses</label>
                <select className="input" value={useSaved} onChange={e => {
                  setUseSaved(e.target.value);
                  const a = user.addresses.find(x => String(x._id) === e.target.value);
                  if (a) setAddr(a);
                }}>
                  <option value="">Enter a new address…</option>
                  {user.addresses.map(a => <option key={a._id} value={String(a._id)}>{a.label} — {a.line1}, {a.city} {a.pincode}</option>)}
                </select>
              </>
            )}
            <div className="form-2col">
              <div><label className="lbl">Full name *</label><input className="input" value={addr.fullName || ''} onChange={e => set('fullName', e.target.value)} autoComplete="name" /></div>
              <div><label className="lbl">Phone *</label><input className="input" value={addr.phone || ''} onChange={e => set('phone', e.target.value)} autoComplete="tel" placeholder="9876543210" /></div>
            </div>
            <label className="lbl">Address line 1 *</label>
            <input className="input" value={addr.line1 || ''} onChange={e => set('line1', e.target.value)} placeholder="Flat, street, landmark" autoComplete="address-line1" />
            <label className="lbl">Address line 2</label>
            <input className="input" value={addr.line2 || ''} onChange={e => set('line2', e.target.value)} autoComplete="address-line2" />
            <div className="form-2col">
              <div><label className="lbl">City *</label><input className="input" value={addr.city || ''} onChange={e => set('city', e.target.value)} autoComplete="address-level2" /></div>
              <div><label className="lbl">State *</label><input className="input" value={addr.state || ''} onChange={e => set('state', e.target.value)} autoComplete="address-level1" placeholder="Maharashtra" /></div>
            </div>
            <div className="form-2col">
              <div><label className="lbl">PIN code *</label><input className="input" value={addr.pincode || ''} onChange={e => set('pincode', e.target.value)} inputMode="numeric" maxLength={6} autoComplete="postal-code" /></div>
              <div><label className="lbl">Order notes</label><input className="input" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional" /></div>
            </div>
          </section>

          <section className="card" style={{ padding: 24 }}>
            <h3 style={{ marginTop: 0, fontSize: 24 }}>2 · Payment</h3>
            <label className={`pay-option${payment === 'RAZORPAY' ? ' active' : ''}`}>
              <input type="radio" name="pay" checked={payment === 'RAZORPAY'} onChange={() => setPayment('RAZORPAY')} />
              <span><b>Pay Online — UPI, Cards, Net Banking</b>
                <span>{onlineEnabled === false ? 'Online payments not configured on this server yet (add Razorpay test keys).' : 'Secured by Razorpay · GPay, PhonePe, Paytm & all major cards'}</span></span>
              {onlineEnabled === false && <span className="badge beige" style={{ marginLeft: 'auto' }}>COD only</span>}
            </label>
            <label className={`pay-option${payment === 'COD' ? ' active' : ''}`}>
              <input type="radio" name="pay" checked={payment === 'COD'} onChange={() => setPayment('COD')} />
              <span><b>Cash on Delivery</b><span>Pay in cash or UPI when your order arrives. No prepayment needed.</span></span>
            </label>
            <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>🔒 Card details never touch our servers — payments are processed by Razorpay PCI-DSS infrastructure. By placing this order you agree to our <Link to="/terms" style={{ textDecoration: 'underline' }}>Terms</Link> &amp; <Link to="/returns" style={{ textDecoration: 'underline' }}>Return Policy</Link>.</p>
          </section>
        </div>

        <aside className="card summary">
          <h3 style={{ marginTop: 0, fontSize: 24 }}>Your Order</h3>
          <div style={{ maxHeight: 240, overflow: 'auto' }}>
            {cartItems.map((i, n) => (
              <div key={n} className="order-item">
                <img src={i.image} alt="" onError={imgFallback} />
                <div style={{ flex: 1, fontSize: 13 }}><b>{i.name}</b><div style={{ color: 'var(--muted)' }}>{i.size} {i.color} · ×{i.qty}</div></div>
                <b style={{ fontSize: 14 }}>{inr(i.price * i.qty)}</b>
              </div>
            ))}
          </div>
          <label className="lbl">Discount coupon</label>
          {coupon ? (
            <div className="ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span><b>{coupon.code}</b> applied</span>
              <button onClick={() => { setCoupon(null); setCouponCode(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 800 }}>✕</button>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" placeholder="WELCOME10" value={couponCode} onChange={e => setCouponCode(e.target.value.toUpperCase())} style={{ textTransform: 'uppercase' }} />
                <button className="btn sm" onClick={applyCoupon} disabled={applying || !couponCode.trim()}>{applying ? '…' : 'Apply'}</button>
              </div>
              {couponErr && <div className="field-err">{couponErr}</div>}
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Try WELCOME10 · AURELO20 · FLAT500</div>
            </>
          )}
          <div style={{ marginTop: 14 }}>
            <div className="summary-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
            {discount > 0 && <div className="summary-row" style={{ color: 'var(--success)', fontWeight: 700 }}><span>Coupon ({coupon.code})</span><span>−{inr(discount)}</span></div>}
            <div className="summary-row"><span>Shipping</span><span>{shipping === 0 ? 'FREE' : inr(shipping)}</span></div>
            <div className="summary-row total"><span>Total</span><span>{inr(total)}</span></div>
          </div>
          <button className="btn goldbtn" style={{ width: '100%', marginTop: 16 }} onClick={placeOrder} disabled={placing}>
            {placing ? 'Processing…' : payment === 'RAZORPAY' ? `Pay ${inr(total)} Securely` : `Place Order · ${inr(total)}`}
          </button>
        </aside>
      </div>
    </div>
  );
}
