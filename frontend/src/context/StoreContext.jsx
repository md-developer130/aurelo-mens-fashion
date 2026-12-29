import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client.js';

const StoreCtx = createContext(null);
export const useStore = () => useContext(StoreCtx);

const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

export function StoreProvider({ children }) {
  const [user, setUser] = useState(() => load('aurelo_user', null));
  const [cartItems, setCartItems] = useState(() => load('aurelo_cart', [])); // {productId,name,image,price,size,color,qty}
  const [wishlistIds, setWishlistIds] = useState(() => load('aurelo_wishlist', []));
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);

  const toast = useCallback((msg, kind = '') => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);

  useEffect(() => save('aurelo_cart', cartItems), [cartItems]);
  useEffect(() => save('aurelo_wishlist', wishlistIds), [wishlistIds]);

  const subtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);

  // ---- Auth ----
  const applyAuth = useCallback(async ({ token, user: u }) => {
    localStorage.setItem('aurelo_token', token);
    save('aurelo_user', u);
    setUser(u);
    if (u.wishlist) setWishlistIds(prev => [...new Set([...prev, ...u.wishlist.map(w => typeof w === 'string' ? w : w._id)])]);
    // Merge guest cart into DB cart
    const guest = load('aurelo_cart', []);
    if (guest.length) {
      try {
        const { cart } = await api.post('/api/cart/sync', { items: guest.map(i => ({ productId: i.productId, size: i.size, color: i.color, qty: i.qty })) });
        setCartItems(cart.items.map(i => ({
          productId: i.product._id, name: i.product.name, image: i.product.images?.[0] || '',
          price: i.product.price, size: i.size, color: i.color, qty: i.qty,
        })));
      } catch { /* keep local cart */ }
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('aurelo_token');
    localStorage.removeItem('aurelo_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('aurelo_token')) return;
    try { const { user: u } = await api.get('/api/auth/me'); setUser(u); save('aurelo_user', u); } catch { logout(); }
  }, [logout]);

  // ---- Cart ----
  const addToCart = useCallback((product, { size, color, qty = 1 } = {}) => {
    const chosenSize = size || product.sizes?.find(s => s.stock > 0)?.size || product.sizes?.[0]?.size || '';
    const chosenColor = color || product.colors?.[0]?.name || '';
    setCartItems(prev => {
      const ex = prev.find(i => i.productId === product._id && i.size === chosenSize && i.color === chosenColor);
      if (ex) return prev.map(i => i === ex ? { ...i, qty: i.qty + qty } : i);
      return [...prev, { productId: product._id, name: product.name, image: product.images?.[0] || '', price: product.price, size: chosenSize, color: chosenColor, qty }];
    });
    if (localStorage.getItem('aurelo_token'))
      api.post('/api/cart/items', { productId: product._id, size: chosenSize, color: chosenColor, qty }).catch(() => {});
    toast(`Added to bag — ${product.name}`, 'success');
  }, [toast]);

  const updateQty = useCallback((idx, qty) => {
    setCartItems(prev => prev.map((i, n) => n === idx ? { ...i, qty: Math.max(1, qty) } : i));
  }, []);
  const removeFromCart = useCallback((idx) => setCartItems(prev => prev.filter((_, n) => n !== idx)), []);
  const clearCart = useCallback(() => {
    setCartItems([]);
    if (localStorage.getItem('aurelo_token')) api.del('/api/cart').catch(() => {});
  }, []);

  // ---- Wishlist ----
  const toggleWishlist = useCallback(async (product) => {
    const id = typeof product === 'string' ? product : product._id;
    const has = wishlistIds.includes(id);
    setWishlistIds(prev => has ? prev.filter(x => x !== id) : [...prev, id]);
    toast(has ? 'Removed from wishlist' : 'Saved to wishlist', 'success');
    if (localStorage.getItem('aurelo_token')) {
      try { const { wishlist } = await api.post('/api/auth/wishlist/toggle', { productId: id }); setWishlistIds(wishlist.map(w => w._id || w)); } catch {}
    }
  }, [wishlistIds, toast]);
  const isWishlisted = useCallback((id) => wishlistIds.includes(id), [wishlistIds]);

  const value = useMemo(() => ({
    user, setUser, applyAuth, logout, refreshUser,
    cartItems, cartCount, subtotal, addToCart, updateQty, removeFromCart, clearCart, setCartItems,
    wishlistIds, toggleWishlist, isWishlisted,
    toasts, toast,
  }), [user, cartItems, wishlistIds, toasts, subtotal, cartCount, applyAuth, logout, refreshUser, addToCart, updateQty, removeFromCart, clearCart, toggleWishlist, isWishlisted, toast]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
