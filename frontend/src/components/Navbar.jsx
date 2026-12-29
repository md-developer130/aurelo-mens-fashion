import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { Logo } from './ui.jsx';

const LINKS = [
  ['Home', '/'],
  ['Shop', '/shop'],
  ['T-Shirts', '/shop?category=T-Shirts'],
  ['Shirts', '/shop?category=Shirts'],
  ['Jeans', '/shop?category=Jeans'],
  ['Jackets', '/shop?category=Jackets'],
  ['Accessories', '/shop?category=Accessories'],
];

export default function Navbar() {
  const { user, logout, cartCount, wishlistIds, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const menuRef = useRef(null);

  useEffect(() => {
    const h = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const submitSearch = e => { e.preventDefault(); navigate(`/shop?search=${encodeURIComponent(query)}`); setOpen(false); };

  return (
    <>
      <div className="topbar">Complimentary shipping over ₹999 &nbsp;·&nbsp; Use code <b>WELCOME10</b> for 10% off</div>
      <header className="navbar">
        <div className="container nav-inner">
          <button className="icon-btn hamburger" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
          <Link to="/" aria-label="AURELO home"><Logo /></Link>
          <nav className={`nav-links${open ? ' open' : ''}`} onClick={() => setOpen(false)}>
            {LINKS.map(([label, to]) => (
              <NavLink key={label} to={to} end={to === '/'} className={({ isActive }) => isActive ? 'active' : ''}>{label}</NavLink>
            ))}
          </nav>
          <div className="nav-actions">
            <form onSubmit={submitSearch} className="search-box" style={{ maxWidth: 160, display: 'flex' }}>
              <input className="input" style={{ padding: '8px 12px', borderRadius: 999 }} placeholder="Search…" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search products" />
            </form>
            <button className="icon-btn" aria-label="Wishlist" onClick={() => navigate('/wishlist')}>
              ♡{wishlistIds.length > 0 && <span className="count-dot">{wishlistIds.length}</span>}
            </button>
            <button className="icon-btn" aria-label="Shopping bag" onClick={() => navigate('/cart')}>
              🛍{cartCount > 0 && <span className="count-dot">{cartCount}</span>}
            </button>
            {user ? (
              <div className="user-menu" ref={menuRef}>
                <button className="icon-btn" style={{ background: 'var(--black)', color: 'var(--gold)', fontWeight: 800 }} onClick={() => setMenu(!menu)} aria-label="Account">
                  {user.name?.[0]?.toUpperCase()}
                </button>
                {menu && (
                  <div className="dropdown">
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--line)', marginBottom: 6 }}>
                      <b>{user.name}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{user.email}</div>
                    </div>
                    <Link to="/profile" onClick={() => setMenu(false)}>My Profile &amp; Orders</Link>
                    <Link to="/wishlist" onClick={() => setMenu(false)}>Wishlist</Link>
                    {user.role === 'admin' && <Link to="/admin" onClick={() => setMenu(false)}>Admin Dashboard</Link>}
                    <button onClick={() => { logout(); setMenu(false); navigate('/'); toast('Logged out'); }}>Logout</button>
                  </div>
                )}
              </div>
            ) : (
              <button className="btn sm" onClick={() => navigate('/login')}>Login</button>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
