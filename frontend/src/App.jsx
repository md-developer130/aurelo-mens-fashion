import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Profile from './pages/Profile.jsx';
import { About, Contact, FAQ, NotFound, OrderPage, Privacy, Returns, Terms, Wishlist } from './pages/Misc.jsx';
import { AdminCoupons, AdminCustomers, AdminDashboard, AdminLayout, AdminOrders, AdminProducts } from './admin/Admin.jsx';

function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toast-wrap" aria-live="polite">
      {toasts.map(t => <div key={t.id} className={`toast${t.kind === 'success' ? ' success' : ''}`}>{t.msg}</div>)}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      {/* basename = Vite base: '/' locally/on Vercel, '/aurelo-mens-fashion/' on GitHub Pages */}
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:id" element={<OrderPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/returns" element={<Returns />} />

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="coupons" element={<AdminCoupons />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <Footer />
        <Toasts />
      </BrowserRouter>
    </StoreProvider>
  );
}
