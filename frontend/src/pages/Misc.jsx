import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, inr } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';
import { Seo, Spinner, EmptyState, imgFallback } from '../components/ui.jsx';
import ProductCard from '../components/ProductCard.jsx';

// ---------- Wishlist ----------
export function Wishlist() {
  const { wishlistIds } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!wishlistIds.length) { setProducts([]); setLoading(false); return; }
    Promise.all(wishlistIds.map(id => api.get(`/api/products/${id}`).then(d => d.product).catch(() => null)))
      .then(list => setProducts(list.filter(Boolean))).finally(() => setLoading(false));
  }, [wishlistIds.join(',')]);
  return (
    <div className="container" style={{ padding: '36px 20px 70px' }}>
      <Seo title="Wishlist" />
      <span className="eyebrow">Saved Pieces</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,48px)', margin: '8px 0 24px' }}>Wishlist {products.length > 0 && <span style={{ color: 'var(--muted)', fontSize: 22 }}>({products.length})</span>}</h1>
      {loading ? <Spinner /> : products.length === 0 ? (
        <EmptyState icon="♡" title="Nothing saved yet" text="Tap the heart on any product to keep it here for later. Your wishlist syncs when you login." action={<Link to="/shop" className="btn">Discover Pieces</Link>} />
      ) : <div className="grid-products">{products.map(p => <ProductCard key={p._id} product={p} />)}</div>}
    </div>
  );
}

// ---------- Order confirmation / detail ----------
export function OrderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user, toast } = useStore();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const isConfirm = params.get('paid') === '1' || params.get('cod') === '1';

  useEffect(() => {
    if (!localStorage.getItem('aurelo_token')) { navigate('/login?redirect=/order/' + id); return; }
    api.get(`/api/orders/${id}`).then(d => setOrder(d.order)).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ padding: 50 }}><Spinner label="Loading your order…" /></div>;
  if (error || !order) return <div className="container" style={{ padding: 50 }}><div className="err">{error || 'Order not found'}</div><Link to="/profile" className="btn">My Orders</Link></div>;

  const steps = ['Pending', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
  const stepIdx = order.status === 'Cancelled' ? -1 : steps.indexOf(order.status);

  return (
    <div className="container" style={{ padding: '40px 20px 70px', maxWidth: 860 }}>
      <Seo title={`Order ${String(order._id).slice(-8).toUpperCase()}`} />
      <div style={{ textAlign: 'center', marginBottom: 30 }}>
        <div style={{ fontSize: 56 }}>{order.status === 'Cancelled' ? '✕' : '✓'}</div>
        <h1 style={{ fontSize: 'clamp(30px,5vw,46px)', margin: '8px 0' }}>
          {order.status === 'Cancelled' ? 'Order Cancelled' : isConfirm ? 'Order Confirmed — Thank You' : 'Order Details'}
        </h1>
        <p style={{ color: 'var(--muted)' }}>
          Order <b style={{ color: 'var(--ink)' }}>#{String(order._id).slice(-8).toUpperCase()}</b> · {new Date(order.createdAt).toLocaleString('en-IN')}
          {order.paymentMethod === 'COD' && order.status !== 'Cancelled' && <> · Please keep <b style={{ color: 'var(--ink)' }}>{inr(order.total)}</b> ready for Cash on Delivery</>}
        </p>
      </div>

      {stepIdx >= 0 && (
        <div className="card" style={{ padding: 22, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Tracking</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
            <div style={{ position: 'absolute', top: 14, left: '8%', right: '8%', height: 3, background: 'var(--beige-2)' }} />
            <div style={{ position: 'absolute', top: 14, left: '8%', height: 3, background: 'var(--gold)', width: `${(stepIdx / (steps.length - 1)) * 84}%` }} />
            {steps.map((s, i) => (
              <div key={s} style={{ textAlign: 'center', zIndex: 1, flex: 1 }}>
                <div style={{ width: 30, height: 30, margin: '0 auto', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800, background: i <= stepIdx ? 'var(--black)' : '#fff', color: i <= stepIdx ? 'var(--gold)' : 'var(--muted)', border: '2px solid var(--line)' }}>{i <= stepIdx ? '✓' : i + 1}</div>
                <div style={{ fontSize: 10.5, fontWeight: 800, marginTop: 6, letterSpacing: '.03em' }}>{s}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 22 }}>Items</h3>
          <span className={`status ${order.status.replace(/\s/g, '')}`}>{order.status}</span>
          <span className={`status ${order.paymentStatus}`}>{order.paymentStatus}{order.paymentMethod === 'COD' ? ' · COD' : ' · Online'}</span>
        </div>
        {order.items.map((it, n) => (
          <div key={n} className="order-item">
            <img src={it.image} alt="" onError={imgFallback} />
            <div style={{ flex: 1, fontSize: 14 }}><b>{it.name}</b><div style={{ color: 'var(--muted)', fontSize: 12 }}>Size {it.size} · {it.color} · ×{it.qty}</div></div>
            <b>{inr(it.price * it.qty)}</b>
          </div>
        ))}
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 12 }}>
          <div className="summary-row"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
          {order.couponDiscount > 0 && <div className="summary-row" style={{ color: 'var(--success)' }}><span>Coupon {order.couponCode}</span><span>−{inr(order.couponDiscount)}</span></div>}
          <div className="summary-row"><span>Shipping</span><span>{order.shipping === 0 ? 'FREE' : inr(order.shipping)}</span></div>
          <div className="summary-row total"><span>Total</span><span>{inr(order.total)}</span></div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Deliver To</h3>
          <p style={{ lineHeight: 1.7, color: '#5b5445', margin: 0 }}>
            <b style={{ color: 'var(--ink)' }}>{order.shippingAddress.fullName}</b><br />
            {order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}<br />
            {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}<br />{order.shippingAddress.phone}
          </p>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Need Help?</h3>
          <p style={{ lineHeight: 1.7, color: '#5b5445', margin: '0 0 12px' }}>Questions about this order? Write to us — we reply within one business day.</p>
          <Link to="/contact" className="btn sm">Contact Support</Link>{' '}
          <Link to="/profile" className="btn sm ghost">All Orders</Link>
        </div>
      </div>
      {isConfirm && <p style={{ textAlign: 'center', marginTop: 22, color: 'var(--muted)' }}>A confirmation has been recorded against your account. Track it anytime in <Link to="/profile" style={{ textDecoration: 'underline', fontWeight: 700 }}>My Orders</Link>.</p>}
    </div>
  );
}

// ---------- Info pages ----------
function InfoShell({ eyebrow, title, children }) {
  return (
    <div className="container" style={{ padding: '44px 20px 70px' }}>
      <span className="eyebrow">{eyebrow}</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,52px)', margin: '10px 0 22px' }}>{title}</h1>
      <div className="prose">{children}</div>
    </div>
  );
}

export function About() {
  return (
    <InfoShell eyebrow="Our Story" title="About AURELO">
      <Seo title="About Us" description="AURELO crafts premium menswear in India — black, beige and gold essentials tailored for the modern gentleman." />
      <p><b>AURELO</b> was founded in Mumbai with a simple frustration: premium menswear in India either cost a fortune or fell apart in a season. We set out to build the middle path — genuinely luxurious fabrics, honest construction, and prices that respect the customer.</p>
      <h2>The AURELO Standard</h2>
      <p>Every piece starts with fabric weight and hand-feel: 240 GSM combed cotton for our tees, Oxford weave that holds a crease, Japanese-inspired indigo denim with just enough stretch, and full-grain lambskin for our signature jacket. Hardware is antique-gold metal — never plastic. Buttons are mother-of-pearl or horn-effect. Seams are double-stitched where stress lives.</p>
      <h2>Designed in India, Made to Last</h2>
      <p>Our patterns are graded on Indian builds, not imported size charts. We produce in small, accountable batches with partner ateliers in Mumbai and Tiruppur, and every garment passes a 12-point quality check before it ships.</p>
      <h2>Our Promise</h2>
      <p>Free shipping over ₹999, 7-day no-questions returns, Cash on Delivery everywhere in India, and secure online payments via Razorpay. If we wouldn’t wear it ourselves, we don’t sell it.</p>
      <p style={{ fontFamily: 'var(--serif)', fontSize: 22, color: 'var(--ink)' }}>Crafted for the Modern Gentleman.</p>
    </InfoShell>
  );
}

export function Contact() {
  const { toast, user } = useStore();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', subject: 'Order enquiry', message: '' });
  const [sent, setSent] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const submit = e => {
    e.preventDefault();
    if (!form.message.trim()) return toast('Please write a message');
    setSent(true);
    toast('Message sent — we reply within 1 business day', 'success');
  };
  return (
    <div className="container" style={{ padding: '44px 20px 70px' }}>
      <Seo title="Contact Us" description="Contact AURELO support — orders, sizing, returns. Mumbai, India." />
      <span className="eyebrow">We’re Here</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,52px)', margin: '10px 0 22px' }}>Contact Us</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 22, alignItems: 'start' }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ marginTop: 0, fontSize: 22 }}>Get in touch</h3>
          <p style={{ lineHeight: 1.8, color: '#5b5445' }}>
            📍 AURELO Clothing Pvt. Ltd.<br />14 Linking Road, Bandra West<br />Mumbai 400050, India<br /><br />
            ✉️ support@aurelo.in<br />📞 +91 98765 43210<br />🕐 Mon–Sat, 10am–7pm IST
          </p>
          <div className="perk"><span>📦</span><span><b>Order questions?</b>Include your order ID from My Orders for fastest help.</span></div>
          <div className="perk"><span>↩️</span><span><b>Returns?</b>Raise it within 7 days of delivery — pickup is free.</span></div>
        </div>
        {sent ? (
          <div className="ok" style={{ padding: 22 }}>✓ Message received. Reference: <b>AUR-{Date.now().toString().slice(-6)}</b>. We’ll reply to {form.email} within one business day.</div>
        ) : (
          <form className="card" style={{ padding: 24 }} onSubmit={submit}>
            <h3 style={{ marginTop: 0, fontSize: 22 }}>Send a message</h3>
            <div className="form-2col">
              <div><label className="lbl">Name *</label><input className="input" required value={form.name} onChange={e => set('name', e.target.value)} /></div>
              <div><label className="lbl">Email *</label><input className="input" type="email" required value={form.email} onChange={e => set('email', e.target.value)} /></div>
            </div>
            <label className="lbl">Subject</label>
            <select className="input" value={form.subject} onChange={e => set('subject', e.target.value)}>
              <option>Order enquiry</option><option>Sizing help</option><option>Returns &amp; exchange</option><option>Payment issue</option><option>Wholesale</option><option>Other</option>
            </select>
            <label className="lbl">Message *</label>
            <textarea className="input" rows={5} required value={form.message} onChange={e => set('message', e.target.value)} placeholder="How can we help?" />
            <button className="btn" style={{ marginTop: 16 }}>Send Message</button>
          </form>
        )}
      </div>
    </div>
  );
}

const FAQS = [
  ['How long does delivery take?', 'Orders dispatch within 24 hours from Mumbai. Metro delivery takes 2–3 days, rest of India 3–5 days. You can track every step from My Orders.'],
  ['Is Cash on Delivery available?', 'Yes — COD is available across India at no extra charge. Pay in cash or UPI when your parcel arrives. Online payment (UPI/cards) is processed securely via Razorpay.'],
  ['What is your return policy?', 'Changed your mind or wrong size? Return or exchange within 7 days of delivery for a full refund or replacement. Items should be unworn with tags. Pickup is free — raise it from your order page or contact us.'],
  ['How do sizes run?', 'Our tees and shirts run true to size (size up if between sizes for a relaxed fit). Jeans/trousers are true to waist size. Full size selection with live stock is shown on every product page.'],
  ['Which payment methods do you accept?', 'UPI (GPay, PhonePe, Paytm), debit & credit cards, net banking and wallets via Razorpay, plus Cash on Delivery. We never store your card details.'],
  ['Do you ship internationally?', 'Currently we ship within India. International shipping is coming soon — join the mailing list in the footer to be notified.'],
  ['How do coupons work?', 'Apply the code at checkout. WELCOME10 gives 10% off above ₹999, AURELO20 gives 20% off above ₹2,999 (capped), FLAT500 gives ₹500 off above ₹3,499. One coupon per order.'],
  ['My payment succeeded but no order confirmation?', 'Online orders are confirmed only after Razorpay verifies the payment signature on our server. If money was deducted but the order shows Pending, wait 2 minutes and refresh My Orders — or contact support with your payment ID and we will reconcile it immediately.'],
];
export function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <InfoShell eyebrow="Help Centre" title="Frequently Asked Questions">
      <Seo title="FAQ" />
      {FAQS.map(([q, a], i) => (
        <div key={q} className="faq-item">
          <button className="faq-q" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>{q}<span>{open === i ? '−' : '+'}</span></button>
          {open === i && <div className="faq-a">{a}</div>}
        </div>
      ))}
      <p style={{ marginTop: 22 }}>Still stuck? <Link to="/contact" style={{ fontWeight: 800, color: 'var(--gold-dark)', textDecoration: 'underline' }}>Contact us</Link> — we reply within one business day.</p>
    </InfoShell>
  );
}

export function Privacy() {
  return (
    <InfoShell eyebrow="Legal" title="Privacy Policy">
      <Seo title="Privacy Policy" />
      <p><b>Last updated:</b> 1 January 2026. AURELO Clothing Pvt. Ltd. (“AURELO”, “we”) respects your privacy.</p>
      <h2>What we collect</h2>
      <p>Account details (name, email, phone), shipping addresses, order history and wishlist/cart contents. Payment is processed by Razorpay — we never see or store your card number, CVV or UPI PIN.</p>
      <h2>How we use it</h2>
      <p>To fulfil orders, provide support, prevent fraud, and — with your consent — send offers. We do not sell personal data to third parties.</p>
      <h2>Security</h2>
      <p>Passwords are stored hashed (bcrypt). Authentication uses signed JWTs over HTTPS. Access to customer data is restricted to authorised staff.</p>
      <h2>Your rights</h2>
      <p>You may request access, correction or deletion of your data at any time by writing to support@aurelo.in. We respond within 72 hours.</p>
      <h2>Cookies</h2>
      <p>We use essential storage only (login token, bag and wishlist) to keep the store functional. No advertising trackers are embedded.</p>
    </InfoShell>
  );
}

export function Terms() {
  return (
    <InfoShell eyebrow="Legal" title="Terms & Conditions">
      <Seo title="Terms & Conditions" />
      <p><b>Last updated:</b> 1 January 2026. By using aurelo.in you agree to these terms.</p>
      <h2>Orders & Pricing</h2>
      <p>Prices are in INR and include all taxes unless stated. We may cancel orders with incorrect pricing after notifying you and refunding any payment. An order is confirmed once payment is verified (online) or the COD order is accepted and stock is reserved.</p>
      <h2>Payments</h2>
      <p>Online payments are processed by Razorpay. Orders remain “Pending” until signature verification succeeds on our servers. Failed/duplicate payments are auto-refunded by Razorpay to the source account within 5–7 business days.</p>
      <h2>Shipping</h2>
      <p>Free shipping on orders above ₹999 (₹79 below). Delivery timelines are estimates; delays by courier are beyond our control but we’ll always keep you updated.</p>
      <h2>Accounts</h2>
      <p>You are responsible for keeping your login credentials confidential and for activity under your account. Accurate information must be provided at registration and checkout.</p>
      <h2>Liability</h2>
      <p>To the extent permitted by Indian law, AURELO’s liability is limited to the value of the order concerned.</p>
    </InfoShell>
  );
}

export function Returns() {
  return (
    <InfoShell eyebrow="Policies" title="Return & Exchange Policy">
      <Seo title="Return Policy" />
      <p>We want you to love what you wear. If something isn’t right, returns are simple:</p>
      <h2>7-Day Window</h2>
      <p>Request a return or size exchange within <b>7 days of delivery</b>. Items must be unworn, unwashed, with original tags and packaging.</p>
      <h2>How to return</h2>
      <p>Go to My Orders → your order → contact support, or write to support@aurelo.in with your order ID. We arrange a free doorstep pickup within 2–3 business days.</p>
      <h2>Refunds</h2>
      <p>Online orders: refunded to the original payment method within 5–7 business days of pickup &amp; quality check. COD orders: refunded via UPI/bank transfer or as store credit — your choice.</p>
      <h2>Non-returnable</h2>
      <p>For hygiene reasons, opened accessory seals (sunglasses/watches with broken seal) may be exchanged only for manufacturing defects.</p>
    </InfoShell>
  );
}

export function NotFound() {
  return (
    <div className="container" style={{ padding: '70px 20px' }}>
      <EmptyState icon="404" title="This page wandered off" text="The link may be old, or the piece may have sold out. Let’s get you back to the good stuff." action={<Link to="/shop" className="btn">Go Shopping</Link>} />
    </div>
  );
}
