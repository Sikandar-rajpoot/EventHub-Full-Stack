import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, LoaderCircle } from 'lucide-react';
import { isDemo } from '../lib/api.js';

export default function AccountAccess({ mode, hosting = false, nav, onSubmit }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const register = mode === 'register';
  const change = field => event => setForm(previous => ({ ...previous, [field]: event.target.value }));
  const loginPath = hosting ? '/host' : '/login';
  const registerPath = hosting ? '/host/register' : '/register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (register && form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await onSubmit(mode, form, hosting);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="contain auth-shell">
    <div className="auth-photo"><div className="eyebrow"><span className="pulse-dot" /> EVENTHUB</div>
      <div><h2>{hosting ? 'Bring people together.' : 'More than events.'}<br /><em>{hosting ? 'Host with EventHub.' : 'Real memories.'}</em></h2></div>
    </div>
    <div className="auth-form">
      <h1>{hosting ? register ? 'Create an organiser account' : 'Organiser sign in' : register ? 'Create your account' : 'Welcome back'}<span>.</span></h1>
      <p>{hosting ? isDemo ? 'Sign in to manage your events or create a separate organiser account for this browser demo.' :
        'Sign in with an activated organiser account. Send your account email to your EventHub administrator if you need organiser access, then sign in again after activation.' :
        'Discover, save and book events across Pakistan.'}</p>
      {(!hosting || isDemo) && <div className="auth-tabs">
        <button className={!register ? 'active' : ''} onClick={() => nav(loginPath)}>Sign in</button>
        <button className={register ? 'active' : ''} onClick={() => nav(registerPath)}>{hosting ? 'Create organiser account' : 'Create account'}</button>
      </div>}
      <form onSubmit={submit}>
        {register && <label>Full name<input autoComplete="name" required minLength={2} maxLength={100} value={form.name} onChange={change('name')} /></label>}
        <label>Email address<input autoComplete="email" type="email" required value={form.email} onChange={change('email')} /></label>
        <label>Password<span className="input-password"><input required minLength={8} type={show ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'}
          value={form.password} onChange={change('password')} /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}><Eye size={18} /></button></span></label>
        {register && <label>Confirm password<input required type={show ? 'text' : 'password'} autoComplete="new-password" value={form.confirm} onChange={change('confirm')} /></label>}
        {error && <p className="error-line" role="alert">{error}</p>}
        <button type="submit" className="btn btn-coral btn-block" disabled={busy}>
          {busy ? <LoaderCircle className="spin" size={18} /> : register ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
        </button>
      </form>
      {isDemo && !register && <div className="demo-credentials">
        <b>Public demo accounts</b>
        {hosting ? <span>Organiser: organizer@eventhub.demo</span> : <>
          <span>Customer: customer@eventhub.demo</span><span>Organiser: organizer@eventhub.demo</span><span>Admin: admin@eventhub.demo</span>
        </>}
        <small>Use the demo password shown below. These accounts are only available in browser demo mode.</small>
        <strong>Demo1234!</strong>
      </div>}
      {hosting && <button className="auth-back" onClick={() => nav('/login')}>Customer sign in <ArrowRight size={16} /></button>}
      <button className="auth-back" onClick={() => nav('/')}><ArrowLeft size={16} /> Back to EventHub</button>
    </div>
  </section>;
}
