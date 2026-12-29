const BASE = import.meta.env.VITE_API_URL || ''; // empty = Vite proxy to :5000

async function request(path, options = {}) {
  const token = localStorage.getItem('aurelo_token');
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body || {}) }),
  put: (p, body) => request(p, { method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body || {}) }),
  del: (p) => request(p, { method: 'DELETE' }),
};

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const LOGO = { name: 'AURELO' };