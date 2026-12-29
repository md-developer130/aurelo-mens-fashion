import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useStore } from '../context/StoreContext.jsx';
import { Seo } from '../components/ui.jsx';

function useRedirect() {
  const loc = useLocation();
  return new URLSearchParams(loc.search).get('redirect') || '/';
}

export function Login() {
  const { applyAuth, toast } = useStore();
  const navigate = useNavigate();
  const redirect = useRedirect();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async e => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const data = await api.post('/api/auth/login', form);
      await applyAuth(data);
      toast(`Welcome back, ${data.user.name.split(' ')[0]}`, 'success');
      navigate(data.user.role === 'admin' && redirect === '/' ? '/admin' : redirect, { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <Seo title="Login" />
      <form className="card auth-card" onSubmit={submit} noValidate>
        <span className="eyebrow">Welcome Back</span>
        <h1>Login to AURELO</h1>
        <p style={{ color: 'var(--muted)', marginTop: 0 }}>Track orders, manage addresses &amp; checkout faster.</p>
        {error && <div className="err" role="alert">{error}</div>}
        <label className="lbl" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" required autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} />
        <label className="lbl" htmlFor="pw">Password</label>
        <input id="pw" className="input" type="password" required autoComplete="current-password" value={form.password} onChange={e => set('password', e.target.value)} />
        <button className="btn" style={{ width: '100%', marginTop: 22 }} disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
        <p style={{ textAlign: 'center', marginTop: 16 }}>New to AURELO? <Link to="/register" style={{ fontWeight: 800, color: 'var(--gold-dark)' }}>Create an account</Link></p>
      </form>
    </div>
  );
}

export function Register() {
  const { applyAuth, toast } = useStore();
  const navigate = useNavigate();
  const redirect = useRedirect();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async e => {
    e.preventDefault(); setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      const data = await api.post('/api/auth/register', { name: form.name, email: form.email, phone: form.phone, password: form.password });
      await applyAuth(data);
      toast('Account created — WELCOME10 unlocked', 'success');
      navigate(redirect === '/' ? '/shop' : redirect, { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <Seo title="Create Account" />
      <form className="card auth-card" onSubmit={submit} noValidate>
        <span className="eyebrow">Join AURELO</span>
        <h1>Create account</h1>
        <p style={{ color: 'var(--muted)', marginTop: 0 }}>Get 10% off your first order with code WELCOME10.</p>
        {error && <div className="err" role="alert">{error}</div>}
        <label className="lbl" htmlFor="name">Full name *</label>
        <input id="name" className="input" required autoComplete="name" value={form.name} onChange={e => set('name', e.target.value)} />
        <label className="lbl" htmlFor="email">Email *</label>
        <input id="email" className="input" type="email" required autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} />
        <label className="lbl" htmlFor="phone">Phone</label>
        <input id="phone" className="input" type="tel" autoComplete="tel" placeholder="9876543210" value={form.phone} onChange={e => set('phone', e.target.value)} />
        <div className="form-2col">
          <div><label className="lbl">Password *</label><input className="input" type="password" required autoComplete="new-password" value={form.password} onChange={e => set('password', e.target.value)} /></div>
          <div><label className="lbl">Confirm *</label><input className="input" type="password" required autoComplete="new-password" value={form.confirm} onChange={e => set('confirm', e.target.value)} /></div>
        </div>
        <button className="btn" style={{ width: '100%', marginTop: 22 }} disabled={busy}>{busy ? 'Creating…' : 'Create Account'}</button>
        <p style={{ textAlign: 'center', marginTop: 16 }}>Already have an account? <Link to="/login" style={{ fontWeight: 800, color: 'var(--gold-dark)' }}>Login</Link></p>
        <p style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.6 }}>By registering you agree to our <Link to="/terms" style={{ textDecoration: 'underline' }}>Terms</Link> &amp; <Link to="/privacy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>.</p>
      </form>
    </div>
  );
}
