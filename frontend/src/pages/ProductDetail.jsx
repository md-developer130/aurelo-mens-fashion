import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, inr } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';
import { Seo, Spinner, Stars, imgFallback } from '../components/ui.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, addToCart, toggleWishlist, isWishlisted, toast } = useStore();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgIdx, setImgIdx] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [reviewMsg, setReviewMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.get(`/api/products/${id}`)
      .then(async d => {
        if (!alive) return;
        setProduct(d.product); setReviews(d.reviews);
        setSize(d.product.sizes?.find(s => s.stock > 0)?.size || d.product.sizes?.[0]?.size || '');
        setColor(d.product.colors?.[0]?.name || '');
        try {
          const rel = await api.get(`/api/products?category=${encodeURIComponent(d.product.category)}&limit=12`);
          if (alive) setRelated(rel.products.filter(p => p._id !== d.product._id).slice(0, 4));
        } catch {}
      })
      .catch(e => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    window.scrollTo({ top: 0 });
    return () => { alive = false; };
  }, [id]);

  if (loading) return <div className="container" style={{ padding: 40 }}><Spinner label="Loading product…" /></div>;
  if (error || !product) return <div className="container" style={{ padding: 40 }}><div className="err">{error || 'Product not found'} <Link to="/shop" style={{ textDecoration: 'underline' }}>Back to shop</Link></div></div>;

  const selectedSize = product.sizes?.find(s => s.size === size);
  const stock = selectedSize ? selectedSize.stock : (product.sizes || []).reduce((s, x) => s + x.stock, 0);
  const off = product.compareAtPrice > product.price ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100) : 0;
  const wished = isWishlisted(product._id);

  const handleAdd = (buyNow = false) => {
    if (product.sizes?.length > 1 && !size) { setSizeError('Please select a size'); return; }
    const sizeRow = product.sizes.find(s => s.size === size);
    if (sizeRow && qty > sizeRow.stock) { setSizeError(`Only ${sizeRow.stock} available in size ${size}`); return; }
    addToCart(product, { size, color, qty });
    navigate(buyNow ? '/checkout' : '/cart');
  };

  const submitReview = async e => {
    e.preventDefault();
    if (!user) return navigate(`/login?redirect=/product/${id}`);
    setSubmitting(true); setReviewMsg('');
    try {
      const { review, product: updated } = await api.post(`/api/products/${id}/reviews`, reviewForm);
      setReviews(r => [review, ...r]);
      setProduct(updated);
      setReviewForm({ rating: 5, title: '', comment: '' });
      setReviewMsg('Thanks — your review is live.');
      toast('Review published', 'success');
    } catch (err) { setReviewMsg(err.message); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="container" style={{ padding: '30px 20px 70px' }}>
      <Seo title={product.name} description={product.description} />
      <nav style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20 }}>
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link> / <span style={{ color: 'var(--ink)', fontWeight: 700 }}>{product.name}</span>
      </nav>

      <div className="detail-grid">
        <div className="fade-up">
          <div className="detail-media-main">
            <img src={product.images?.[imgIdx]} alt={product.name} onError={imgFallback} />
          </div>
          {product.images?.length > 1 && (
            <div className="thumbs">
              {product.images.map((src, i) => (
                <button key={i} className={`thumb${i === imgIdx ? ' active' : ''}`} onClick={() => setImgIdx(i)} aria-label={`Image ${i + 1}`}>
                  <img src={src} alt="" onError={imgFallback} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="fade-up">
          <span className="eyebrow">{product.category} · {product.sku || 'AURELO'}</span>
          <h1 style={{ fontSize: 'clamp(30px,4vw,44px)', margin: '10px 0 8px', lineHeight: 1.12 }}>{product.name}</h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Stars rating={product.rating} size={17} />
            <span style={{ color: 'var(--muted)', fontSize: 14 }}>{product.rating?.toFixed(1) || 'No rating yet'} · {product.numReviews || 0} reviews</span>
            {product.sold > 0 && <span className="badge beige">{product.sold} sold</span>}
          </div>
          <div className="price" style={{ fontSize: 30, marginTop: 14 }}>
            {inr(product.price)}
            {product.compareAtPrice > product.price && <span className="was" style={{ fontSize: 18 }}>{inr(product.compareAtPrice)}</span>}
            {off > 0 && <span className="off" style={{ fontSize: 15 }}>{off}% OFF</span>}
          </div>
          <p style={{ color: '#5b5445', lineHeight: 1.75, marginTop: 14 }}>{product.description}</p>

          {product.colors?.length > 0 && (
            <>
              <label className="lbl">Colour{color ? ` — ${color}` : ''}</label>
              <div style={{ display: 'flex', gap: 9 }}>
                {product.colors.map(c => (
                  <button key={c.name} className={`color-dot${color === c.name ? ' active' : ''}`} style={{ background: c.hex }} title={c.name} aria-label={c.name} onClick={() => setColor(c.name)} />
                ))}
              </div>
            </>
          )}

          {product.sizes?.length > 0 && (
            <>
              <label className="lbl">Size {size && <span style={{ color: 'var(--gold-dark)' }}>— {size}</span>}</label>
              <div className="size-row">
                {product.sizes.map(s => (
                  <button key={s.size} className={`size-btn${size === s.size ? ' active' : ''}`} disabled={s.stock === 0} onClick={() => { setSize(s.size); setSizeError(''); }}>{s.size}</button>
                ))}
              </div>
              {sizeError && <div className="field-err">{sizeError}</div>}
            </>
          )}

          <div style={{ marginTop: 8 }}>
            {stock === 0 ? (
              <span className="badge" style={{ background: '#fdeeec', color: '#a32015' }}>Out of stock in this size</span>
            ) : stock <= 5 ? (
              <span className="stock-low">⚠ Only {stock} left — order soon</span>
            ) : (
              <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: 13 }}>● In stock, ready to ship</span>
            )}
          </div>

          <label className="lbl">Quantity</label>
          <div className="qty-ctrl">
            <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button>
            <span>{qty}</span>
            <button onClick={() => setQty(qty + 1)} aria-label="Increase">+</button>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
            <button className="btn" style={{ flex: '1 1 180px' }} disabled={stock === 0} onClick={() => handleAdd(false)}>Add to Bag · {inr(product.price * qty)}</button>
            <button className="btn goldbtn" style={{ flex: '1 1 160px' }} disabled={stock === 0} onClick={() => handleAdd(true)}>Buy Now</button>
            <button className="btn ghost" onClick={() => toggleWishlist(product)} aria-label="Wishlist">{wished ? '♥ Saved' : '♡ Save'}</button>
          </div>

          <div style={{ marginTop: 26 }}>
            <div className="perk"><span>🚚</span><span><b>Free shipping over ₹999</b>Dispatched in 24 hrs from Mumbai · delivery 2–5 days</span></div>
            <div className="perk"><span>↩️</span><span><b>7-day easy returns</b>Size exchange or full refund, doorstep pickup</span></div>
            <div className="perk"><span>💵</span><span><b>Cash on Delivery available</b>Or pay securely via UPI / cards with Razorpay</span></div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section style={{ marginTop: 64, maxWidth: 860 }}>
        <span className="eyebrow">Reviews</span>
        <h2 style={{ fontSize: 34, margin: '8px 0 18px' }}>What gentlemen say</h2>
        {reviews.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>No reviews yet — be the first to share how it fits.</p>
        ) : reviews.map(r => (
          <div key={r._id} className="card" style={{ padding: 18, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <b>{r.userName}</b><Stars rating={r.rating} />
            </div>
            {r.title && <b style={{ display: 'block', marginTop: 6 }}>{r.title}</b>}
            <p style={{ color: '#5b5445', lineHeight: 1.65, margin: '6px 0' }}>{r.comment}</p>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{r.verifiedPurchase && ' · ✓ Verified purchase'}</span>
          </div>
        ))}

        <form onSubmit={submitReview} className="card" style={{ padding: 22, marginTop: 20 }}>
          <h3 style={{ margin: '0 0 4px', fontSize: 22 }}>Write a review</h3>
          {reviewMsg && <div className={reviewMsg.startsWith('Thanks') ? 'ok' : 'err'}>{reviewMsg}</div>}
          {!user && <p style={{ color: 'var(--muted)', fontSize: 14 }}>You’ll be asked to login — it takes 30 seconds.</p>}
          <label className="lbl">Your rating</label>
          <div style={{ display: 'flex', gap: 4 }}>
            {[1, 2, 3, 4, 5].map(n => (
              <button type="button" key={n} onClick={() => setReviewForm(f => ({ ...f, rating: n }))} style={{ background: 'none', border: 'none', fontSize: 28, cursor: 'pointer', color: n <= reviewForm.rating ? 'var(--gold)' : '#d8cfba' }} aria-label={`${n} stars`}>★</button>
            ))}
          </div>
          <label className="lbl" htmlFor="rt">Headline</label>
          <input id="rt" className="input" placeholder="Perfect fit…" value={reviewForm.title} onChange={e => setReviewForm(f => ({ ...f, title: e.target.value }))} />
          <label className="lbl" htmlFor="rc">Review *</label>
          <textarea id="rc" className="input" rows={3} required placeholder="How is the fabric, fit and finish?" value={reviewForm.comment} onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))} />
          <button className="btn" style={{ marginTop: 16 }} disabled={submitting}>{submitting ? 'Posting…' : 'Post Review'}</button>
        </form>
      </section>

      {related.length > 0 && (
        <section style={{ marginTop: 60 }}>
          <div className="section-head">
            <div><span className="eyebrow">Complete the look</span><h2>You may also like</h2></div>
            <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="btn ghost sm">More {product.category} →</Link>
          </div>
          <div className="grid-products">{related.map(p => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
