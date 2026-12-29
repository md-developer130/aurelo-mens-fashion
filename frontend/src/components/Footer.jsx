import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './ui.jsx';
import { api } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';

export default function Footer() {
  const { toast } = useStore();
  const [email, setEmail] = useState('');
  const subscribe = async e => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter a valid email');
    try { await api.post('/api/auth/newsletter', { email }); } catch { /* endpoint optional */ }
    toast('Welcome to the AURELO list — WELCOME10 unlocked', 'success');
    setEmail('');
  };
  return (
    <footer className="site">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo dark />
            <p style={{ lineHeight: 1.7, marginTop: 16, maxWidth: 320 }}>
              Premium menswear crafted in India. Black, beige and gold essentials — cut with intention, built to last.
            </p>
            <form onSubmit={subscribe} style={{ display: 'flex', gap: 8, marginTop: 18, maxWidth: 340 }}>
              <input className="input" style={{ background: '#1a1712', borderColor: '#38311f', color: '#fff' }} placeholder="Email for 10% off" value={email} onChange={e => setEmail(e.target.value)} aria-label="Email for newsletter" />
              <button className="btn goldbtn sm" type="submit">Join</button>
            </form>
          </div>
          <div>
            <h5>Shop</h5>
            <Link to="/shop?category=T-Shirts">T-Shirts</Link>
            <Link to="/shop?category=Shirts">Shirts</Link>
            <Link to="/shop?category=Jeans">Jeans</Link>
            <Link to="/shop?category=Trousers">Trousers</Link>
            <Link to="/shop?category=Jackets">Jackets</Link>
            <Link to="/shop?category=Accessories">Accessories</Link>
          </div>
          <div>
            <h5>Company</h5>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/profile">My Account</Link>
            <Link to="/cart">Shopping Bag</Link>
          </div>
          <div>
            <h5>Policies</h5>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/returns">Return &amp; Exchange Policy</Link>
            <Link to="/faq">Shipping Info</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} AURELO Clothing Pvt. Ltd. · Mumbai, India</span>
          <span>UPI · Cards · Net Banking · Cash on Delivery</span>
        </div>
      </div>
    </footer>
  );
}
