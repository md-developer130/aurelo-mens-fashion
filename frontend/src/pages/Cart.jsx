import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { inr } from '../api/client.js';
import { EmptyState, Seo, imgFallback } from '../components/ui.jsx';

export const FREE_SHIP = 999, SHIP_FEE = 79;
export const shippingFor = subtotal => (subtotal === 0 || subtotal >= FREE_SHIP ? 0 : SHIP_FEE);

export default function Cart() {
  const { cartItems, subtotal, updateQty, removeFromCart, user } = useStore();
  const navigate = useNavigate();
  const shipping = shippingFor(subtotal);

  return (
    <div className="container" style={{ padding: '36px 20px 70px' }}>
      <Seo title="Shopping Bag" />
      <span className="eyebrow">Your Bag</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,48px)', margin: '8px 0 24px' }}>Shopping Bag {cartItems.length > 0 && <span style={{ color: 'var(--muted)', fontSize: 22 }}>({cartItems.reduce((s, i) => s + i.qty, 0)} items)</span>}</h1>

      {cartItems.length === 0 ? (
        <EmptyState icon="🛍" title="Your bag is empty" text="Beautiful pieces are waiting. Start with our bestsellers — free shipping over ₹999." action={<Link to="/shop" className="btn">Continue Shopping</Link>} />
      ) : (
        <div className="cart-layout">
          <div className="card" style={{ padding: '6px 22px' }}>
            {subtotal < FREE_SHIP && (
              <div style={{ padding: '16px 0 4px' }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>Add {inr(FREE_SHIP - subtotal)} more for FREE shipping</div>
                <div className="bar-track" style={{ marginTop: 8 }}><div className="bar-fill" style={{ width: `${Math.min(100, (subtotal / FREE_SHIP) * 100)}%` }} /></div>
              </div>
            )}
            {cartItems.map((item, idx) => (
              <div key={idx} className="cart-item">
                <img src={item.image} alt={item.name} onError={imgFallback} onClick={() => navigate(`/product/${item.productId}`)} style={{ cursor: 'pointer' }} />
                <div style={{ flex: 1 }}>
                  <b style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${item.productId}`)}>{item.name}</b>
                  <div style={{ color: 'var(--muted)', fontSize: 13, margin: '4px 0 10px' }}>
                    {item.size && <>Size {item.size}</>}{item.size && item.color && ' · '}{item.color}
                  </div>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="qty-ctrl">
                      <button onClick={() => updateQty(idx, item.qty - 1)} aria-label="Decrease">−</button>
                      <span>{item.qty}</span>
                      <button onClick={() => updateQty(idx, item.qty + 1)} aria-label="Increase">+</button>
                    </span>
                    <button onClick={() => removeFromCart(idx)} style={{ background: 'none', border: 'none', color: 'var(--danger)', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>Remove</button>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="price">{inr(item.price * item.qty)}</div>
                  {item.qty > 1 && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{inr(item.price)} each</div>}
                </div>
              </div>
            ))}
            <div style={{ padding: '16px 0' }}><Link to="/shop" style={{ fontWeight: 800, color: 'var(--gold-dark)' }}>← Continue shopping</Link></div>
          </div>

          <aside className="card summary">
            <h3 style={{ fontSize: 24, marginTop: 0 }}>Order Summary</h3>
            <div className="summary-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
            <div className="summary-row"><span>Shipping</span><span>{shipping === 0 ? <b style={{ color: 'var(--success)' }}>FREE</b> : inr(shipping)}</span></div>
            <div className="summary-row total"><span>Total</span><span>{inr(subtotal + shipping)}</span></div>
            <button className="btn goldbtn" style={{ width: '100%', marginTop: 16 }} onClick={() => navigate(user ? '/checkout' : '/login?redirect=/checkout')}>
              {user ? 'Proceed to Checkout →' : 'Login to Checkout'}
            </button>
            {!user && <p style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center', marginTop: 10 }}>You’ll need an account for secure checkout &amp; order tracking.</p>}
            <div style={{ marginTop: 18, fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>
              🔒 Secure checkout · UPI, cards &amp; COD<br />↩️ 7-day returns · 🚚 Ships in 24 hrs
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
