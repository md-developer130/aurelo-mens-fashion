import { useEffect } from 'react';

export function Stars({ rating = 0, size = 14 }) {
  const full = Math.round(rating);
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(full)}<span className="off">{'★'.repeat(Math.max(0, 5 - full))}</span>
    </span>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return <div role="status" aria-label={label}><div className="spinner" /><p style={{ textAlign: 'center', color: 'var(--muted)' }}>{label}</p></div>;
}

export function Seo({ title, description }) {
  useEffect(() => {
    document.title = title ? `${title} — AURELO` : 'AURELO — Premium Men\'s Fashion India';
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute('content', description);
    }
  }, [title, description]);
  return null;
}

export function Logo({ dark = false }) {
  return (
    <span className="logo" style={dark ? { color: '#fff' } : undefined}>
      <span className="logo-mark"><span>A</span></span>
      <span>AURELO<small>Modern Gentleman</small></span>
    </span>
  );
}

export const FALLBACK_IMG = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80';
export function imgFallback(e) { if (e.currentTarget.src !== FALLBACK_IMG) e.currentTarget.src = FALLBACK_IMG; }

export function EmptyState({ icon = '◇', title, text, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }} className="fade-up">
      <div style={{ fontSize: 52, color: 'var(--gold)' }}>{icon}</div>
      <h2 style={{ fontSize: 28, margin: '10px 0 8px' }}>{title}</h2>
      <p style={{ color: 'var(--muted)', maxWidth: 420, margin: '0 auto 20px', lineHeight: 1.6 }}>{text}</p>
      {action}
    </div>
  );
}
