import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API = process.env.VITE_API_PROXY_TARGET || 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves project sites from /<repo>/ — the Pages workflow sets
  // VITE_BASE=/aurelo-mens-fashion/. Local dev, Cloudflare Pages, Vercel and
  // Netlify (served from a root domain) use '/' — do NOT set VITE_BASE there.
  base: process.env.VITE_BASE || '/',
  server: {
    port: 5173,
    proxy: {
      '/api': API,
      '/uploads': API,
    },
  },
});
