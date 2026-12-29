import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { inr } from '../api/client.js';
import { Stars, imgFallback } from './ui.jsx';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const off = product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100) : 0;
  const stock = product.totalStock ?? (product.sizes || []).reduce((s, x) => s + x.stock, 0);
  const wished = isWishlisted(product._id);

  return (
    <article className="p-card fade-up">
      <div className="p-media" onClick={() => navigate(`/product/${product._id}`)}>
        <div className="badges">
          {off > 0 && <span className="badge sale">−{off}%</span>}
          {product.featured && <span className="badge dark">BESTSELLER</span>}
          {stock === 0 && <span className="badge dark">SOLD OUT</span>}
        </div>
        <button
          className={`wish-btn${wished ? ' active' : ''}`} aria-label="Toggle wishlist"
          onClick={e => { e.stopPropagation(); toggleWishlist(product); }}
        >{wished ? '♥' : '♡'}</button>
        <img src={product.images?.[0]} alt={product.name} loading="lazy" onError={imgFallback} />
      </div>
      <div className="p-info">
        <div className="cat">{product.category}</div>
        <h3 onClick={() => navigate(`/product/${product._id}`)} style={{ cursor: 'pointer' }}>{product.name}</h3>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Stars rating={product.rating} />
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{product.rating?.toFixed(1) || 'New'} ({product.numReviews || 0})</span>
        </div>
        <div className="price" style={{ marginTop: 8 }}>
          {inr(product.price)}
          {product.compareAtPrice > product.price && <span className="was">{inr(product.compareAtPrice)}</span>}
          {off > 0 && <span className="off">Save {off}%</span>}
        </div>
        {stock > 0 && stock <= 5 && <div className="stock-low" style={{ marginTop: 4 }}>Only {stock} left</div>}
        <div className="p-actions">
          <button className="btn sm" disabled={stock === 0} onClick={() => addToCart(product)}>
            {stock === 0 ? 'Sold Out' : 'Add to Bag'}
          </button>
          <button className="btn sm ghost" onClick={() => navigate(`/product/${product._id}`)}>Details</button>
        </div>
      </div>
    </article>
  );
}
