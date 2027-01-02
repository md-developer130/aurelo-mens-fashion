import { resolveFallbackProductGet } from '../data/fallbackProducts.js';

const BASE = import.meta.env.VITE_API_URL || ''; // empty = Vite proxy to :5000 (dev) / bundled preview catalogue (prod)

export const API_URL_CONFIGURED = Boolean(BASE);
// A production build with no API URL is being served as static files only
// (e.g. GitHub Pages) — there is no backend at that origin, so /api/*
// returns the host's 404 page. Product reads fall back to the bundled
// catalogue instead of surfacing that 404; everything else (accounts,
// orders, payments) reports clearly that the backend is not deployed yet.
// Dev mode is untouched: the Vite proxy error still shows as before.
export const STATIC_PREVIEW = import.meta.env.PROD && !BASE;

const BACKEND_NOT_DEPLOYED = 'Backend API is not deployed yet — this preview can browse products, but accounts, checkout and payments need the backend. See README → Deploy.';

async function request(path, options = {}) {
  const token = localStorage.getItem('aurelo_token');
  const isForm = options.body instanceof FormData;
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (networkError) {
    const err = new Error(STATIC_PREVIEW ? BACKEND_NOT_DEPLOYED : 'Could not reach the backend API. Is it running?');
    err.status = 0; err.data = {}; err.cause = networkError;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.message || (STATIC_PREVIEW ? BACKEND_NOT_DEPLOYED : `Request failed (${res.status})`);
    const err = new Error(message);
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}

const isProductRead = (p) => /^\/api\/products(\/[^/?#]+)?\/?(\?.*)?$/.test(p);

export const api = {
  get: async (p) => {
    // No API URL configured (static preview): don't call the static host's
    // /api/* at all — it can only 404 (or serve SPA HTML with a 200).
    if (STATIC_PREVIEW && isProductRead(p)) {
      const fallback = resolveFallbackProductGet(p);
      if (fallback) return fallback;
      const err = new Error('Product not found');
      err.status = 404; err.data = {};
      throw err;
    }
    return request(p);
  },
  post: (p, body) => request(p, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body || {}) }),
  put: (p, body) => request(p, { method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body || {}) }),
  del: (p) => request(p, { method: 'DELETE' }),
};

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const LOGO = { name: 'AURELO' };
