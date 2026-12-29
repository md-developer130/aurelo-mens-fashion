import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, inr } from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import { Seo, Spinner, EmptyState } from '../components/ui.jsx';

const CATEGORIES = ['All', 'T-Shirts', 'Shirts', 'Jeans', 'Trousers', 'Jackets', 'Accessories'];
const SORTS = [
  ['featured', 'Featured'], ['newest', 'Newest'], ['best-selling', 'Best Selling'],
  ['price-low', 'Price: Low to High'], ['price-high', 'Price: High to Low'], ['rating', 'Top Rated'],
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'All';
  const search = params.get('search') || '';
  const sort = params.get('sort') || 'featured';
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [minP, setMinP] = useState('');
  const [maxP, setMaxP] = useState('');
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  const setParam = useCallback((k, v) => {
    const next = new URLSearchParams(params);
    if (v && v !== 'All' && v !== 'featured') next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  }, [params, setParams]);

  const query = useMemo(() => {
    const q = new URLSearchParams({ limit: '60', sort });
    if (category !== 'All') q.set('category', category);
    if (search) q.set('search', search);
    if (minP) q.set('minPrice', minP);
    if (maxP) q.set('maxPrice', maxP);
    if (onlyFeatured) q.set('featured', 'true');
    return q.toString();
  }, [category, search, sort, minP, maxP, onlyFeatured]);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    api.get(`/api/products?${query}`)
      .then(d => { if (alive) { setProducts(d.products); setTotal(d.total); } })
      .catch(e => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [query]);

  const clearFilters = () => { setMinP(''); setMaxP(''); setOnlyFeatured(false); setParams({}, { replace: true }); };

  return (
    <div className="container" style={{ padding: '36px 20px 70px' }}>
      <Seo title={category === 'All' ? 'Shop All Menswear' : `${category} for Men`} description="Shop premium men's T-shirts, shirts, jeans, trousers, jackets and accessories at AURELO India." />
      <span className="eyebrow">The Collection</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,52px)', margin: '8px 0 6px' }}>{category === 'All' ? 'Shop All' : category}</h1>
      <p className="results-meta">{total} product{total !== 1 ? 's' : ''}{search && <> matching “<b>{search}</b>”</>} · Free shipping over ₹999</p>

      <div className="shop-layout" style={{ marginTop: 24 }}>
        <aside className="filters card" style={{ padding: 20 }}>
          <h4 style={{ marginTop: 0 }}>Category</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {CATEGORIES.map(c => (
              <button key={c} className={`chip ${category === c ? 'active' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => setParam('category', c)}>{c}</button>
            ))}
          </div>
          <h4>Price (₹)</h4>
          <div className="range-row">
            <input className="input" type="number" min="0" placeholder="Min" value={minP} onChange={e => setMinP(e.target.value)} aria-label="Minimum price" />
            <span>–</span>
            <input className="input" type="number" min="0" placeholder="Max" value={maxP} onChange={e => setMaxP(e.target.value)} aria-label="Maximum price" />
          </div>
          {(minP || maxP) && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>{inr(minP || 0)} → {maxP ? inr(maxP) : 'any'}</div>}
          <h4>Collections</h4>
          <label style={{ display: 'flex', gap: 9, alignItems: 'center', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={onlyFeatured} onChange={e => setOnlyFeatured(e.target.checked)} style={{ accentColor: 'var(--gold-dark)', width: 17, height: 17 }} />
            Bestsellers only
          </label>
          <h4>Need help?</h4>
          <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>Between sizes? Size up for tees, true-to-size for jeans. Free 7-day exchange on every order.</p>
          <button className="btn ghost sm" onClick={clearFilters} style={{ marginTop: 8 }}>Clear all filters</button>
        </aside>

        <div>
          <div className="toolbar">
            <div className="search-box">
              <input className="input" placeholder="Search tees, jeans, jackets…" value={search} onChange={e => setParam('search', e.target.value)} aria-label="Search products" />
            </div>
            <select className="input" value={sort} onChange={e => setParam('sort', e.target.value)} aria-label="Sort products" style={{ fontWeight: 700 }}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          {loading ? <Spinner label="Loading products…" /> : error ? (
            <div className="err">{error}<div style={{ marginTop: 8 }}><button className="btn sm" onClick={() => window.location.reload()}>Retry</button></div></div>
          ) : products.length === 0 ? (
            <EmptyState icon="◎" title="No matches found" text="Try a different search or clear the filters — new drops land every week." action={<button className="btn" onClick={clearFilters}>Clear filters</button>} />
          ) : (
            <div className="grid-products" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(215px,1fr))' }}>
              {products.map(p => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
