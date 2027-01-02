import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, STATIC_PREVIEW } from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import { Seo, Spinner, imgFallback } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';

const CATEGORIES = [
  { name: 'T-Shirts', img: 'photo-1521572163474-6864f9cf17ab', blurb: '240 GSM essentials' },
  { name: 'Shirts', img: 'photo-1596755094514-f87e34085b2c', blurb: 'Oxford & formal' },
  { name: 'Jeans', img: 'photo-1542272604-787c3835535d', blurb: 'Slim straight denim' },
  { name: 'Trousers', img: 'photo-1473966968600-fa801b869a1f', blurb: 'Tailored chinos' },
  { name: 'Jackets', img: 'photo-1551028719-00167b16eac5', blurb: 'Leather & wool' },
  { name: 'Accessories', img: 'photo-1523170335258-f5ed11844a49', blurb: 'Gold watches & more' },
];
const U = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`;

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [best, setBest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { toast } = useStore();

  useEffect(() => {
    (async () => {
      try {
        const [a, b] = await Promise.all([
          api.get('/api/products?featured=true&limit=8'),
          api.get('/api/products?sort=best-selling&limit=4'),
        ]);
        setFeatured(a.products); setBest(b.products);
      } catch (e) { setError(STATIC_PREVIEW ? 'Could not load products. Please try again.' : 'Could not load products. Is the backend running on port 5000?'); }
      finally { setLoading(false); }
    })();
  }, []);

  const copyCoupon = code => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast(`Code ${code} copied — apply at checkout`, 'success');
  };

  return (
    <>
      <Seo />
      {/* HERO */}
      <section className="hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">New Season · AW ’26</span>
            <h1>Dress Like<br />You <em>Mean It.</em></h1>
            <p>Premium menswear in black, beige and gold — heavyweight tees, Oxford shirts, sculpted denim and leather jackets, tailored in India for the modern gentleman.</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
              <Link to="/shop" className="btn goldbtn">Shop the Collection →</Link>
              <Link to="/shop?category=Jackets" className="btn ghost" style={{ color: '#fff', borderColor: '#fff' }}>Explore Jackets</Link>
            </div>
            <div className="hero-stats">
              <div><b>50k+</b><span>Gentlemen dressed</span></div>
              <div><b>4.8★</b><span>Average rating</span></div>
              <div><b>7 days</b><span>Easy returns</span></div>
            </div>
          </div>
          <div className="hero-img">
            <img src={U('photo-1519085360753-af0119f7cbe7')} alt="Man wearing premium AURELO tailored suit" onError={imgFallback} />
          </div>
        </div>
      </section>

      {/* PERKS */}
      <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14, padding: '28px 20px 0' }}>
        {[
          ['🚚', 'Free Shipping', 'On all orders over ₹999, across India'],
          ['↩️', '7-Day Returns', 'No-questions exchange or refund'],
          ['🔒', 'Secure Payments', 'UPI, cards & COD via Razorpay'],
          ['✂️', 'Tailored Fit', 'Designed & finished in Mumbai'],
        ].map(([i, t, s]) => (
          <div key={t} className="card" style={{ padding: 18, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 24 }}>{i}</span><span><b>{t}</b><div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 3 }}>{s}</div></span>
          </div>
        ))}
      </div>

      {/* CATEGORIES */}
      <section className="section" style={{ paddingBottom: 20 }}>
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Curated Collections</span><h2>Shop by Category</h2></div>
            <Link to="/shop" className="btn ghost sm">View everything →</Link>
          </div>
          <div className="cat-grid">
            {CATEGORIES.map(c => (
              <div key={c.name} className="cat-card" onClick={() => navigate(`/shop?category=${encodeURIComponent(c.name)}`)}>
                <img src={U(c.img)} alt={`${c.name} collection`} loading="lazy" onError={imgFallback} />
                <div className="label"><span>{c.blurb}</span><h3>{c.name}</h3></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section className="section beige">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Handpicked</span><h2>Featured Pieces</h2></div>
            <p>Our most-loved silhouettes — weighted fabrics, clean lines and hardware that feels as good as it looks.</p>
          </div>
          {loading ? <Spinner label="Curating the collection…" /> : error ? <div className="err">{error}</div> : (
            <div className="grid-products">
              {featured.map(p => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* PROMO */}
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container">
          <div className="promo">
            <div>
              <span className="eyebrow">Limited Period Offer</span>
              <h2>Up to 20% Off Your<br />First AURELO Order</h2>
              <p style={{ color: '#cfc8b8', lineHeight: 1.65 }}>New here? Start with <b style={{ color: '#fff' }}>WELCOME10</b> for 10% off, or go bigger with <b style={{ color: '#fff' }}>AURELO20</b> on orders above ₹2,999. Tap a code to copy it.</p>
              <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
                <button className="coupon-code" onClick={() => copyCoupon('WELCOME10')}>WELCOME10 ⧉</button>
                <button className="coupon-code" onClick={() => copyCoupon('AURELO20')}>AURELO20 ⧉</button>
                <button className="coupon-code" onClick={() => copyCoupon('FLAT500')}>FLAT500 ⧉</button>
              </div>
            </div>
            <img src={U('photo-1507679799987-c73779587ccf')} alt="Man in tailored AURELO blazer" style={{ borderRadius: 16, aspectRatio: '4/3', objectFit: 'cover' }} onError={imgFallback} />
          </div>
        </div>
      </section>

      {/* BESTSELLERS + EDITORIAL */}
      <section className="section beige" style={{ paddingTop: 40 }}>
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Most Wanted</span><h2>Bestsellers</h2></div>
            <Link to="/shop?sort=best-selling" className="btn ghost sm">See all bestsellers →</Link>
          </div>
          {loading ? <Spinner /> : (
            <div className="grid-products">{best.map(p => <ProductCard key={p._id} product={p} />)}</div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 18, marginTop: 54 }}>
            {[
              ['The Fabric', '240 GSM combed cotton, Japanese indigo denim and full-grain lambskin — weighted, breathable and built to hold shape wash after wash.'],
              ['The Fit', 'Every pattern is graded on real Indian builds. Slim where it should be slim, structured where it should hold its line.'],
              ['The Finish', 'Antique-gold hardware, mother-of-pearl buttons and pick-stitched lapels. Details you feel before you see.'],
            ].map(([t, s]) => (
              <div key={t} style={{ padding: '8px 4px' }}>
                <div style={{ width: 38, height: 3, background: 'var(--gold)', marginBottom: 14 }} />
                <h3 style={{ fontSize: 24, margin: '0 0 8px' }}>{t}</h3>
                <p style={{ color: 'var(--muted)', lineHeight: 1.7, margin: 0 }}>{s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
