import { useState } from 'react';
import { ArrowLeft, ArrowRight, Clock3, Eye, LoaderCircle } from 'lucide-react';
import { isDemo } from '../lib/api.js';

export default function AccountAccess({ mode, hosting = false, nav, onSubmit }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', organizationName: '', phone: '', city: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const register = mode === 'register';
  const application = hosting && register && !isDemo;
  const change = field => event => setForm(previous => ({ ...previous, [field]: event.target.value }));
  const loginPath = hosting ? '/host' : '/login';
  const registerPath = hosting ? '/host/register' : '/register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (register && form.password !== form.confirm) return setError('Passwords do not match.');
    if (register && new TextEncoder().encode(form.password).length > 72) return setError('Use a password no longer than 72 UTF-8 bytes.');
    setBusy(true);
    try {
      const account = await onSubmit(mode, form, hosting);
      if (application) {
        if (account?.organizerStatus !== 'pending') throw Error('The server did not confirm your application.');
        setForm(previous => ({ ...previous, password: '', confirm: '' }));
        setSubmitted(true);
      }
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
      {submitted ? <div className="organizer-application-success">
        <div role="status"><Clock3 size={28} aria-hidden="true" /><h1>Awaiting Admin Approval<span>.</span></h1>
          <p>Your application was saved. Once an administrator approves it, sign in with the email and password you just registered to create and publish events.</p>
        </div>
        <button className="btn btn-coral" onClick={() => nav(loginPath)}>Back to organiser sign in <ArrowRight size={17} /></button>
      </div> : <>
      <h1>{hosting ? register ? 'Create an organiser account' : 'Organiser sign in' : register ? 'Create your account' : 'Welcome back'}<span>.</span></h1>
      <p>{hosting ? isDemo ? 'Sign in to manage your events or create a separate organiser account for this browser demo.' :
        'Sign in with an approved organiser account, or create an account and request organiser access. An administrator approves access before you can publish events.' :
        'Discover, save and book events across Pakistan.'}</p>
      {(!hosting || register) && <div className="auth-tabs">
        <button className={!register ? 'active' : ''} onClick={() => nav(loginPath)} aria-current={!register ? 'page' : undefined}>Sign in</button>
        <button className={register ? 'active' : ''} onClick={() => nav(registerPath)} aria-current={register ? 'page' : undefined}>{hosting ? 'Create Organiser Account' : 'Create account'}</button>
      </div>}
      <form onSubmit={submit}>
        {register && <label>Full name<input autoComplete="name" required minLength={2} maxLength={100} value={form.name} onChange={change('name')} /></label>}
        <label>Email address<input autoComplete="email" type="email" required maxLength={160} value={form.email} onChange={change('email')} /></label>
        {application && <>
          <label>Organisation or business name<input autoComplete="organization" required minLength={2} maxLength={120} value={form.organizationName} onChange={change('organizationName')} /></label>
          <div className="organizer-signup-fields">
            <label>Phone number<input type="tel" autoComplete="tel" required maxLength={30} value={form.phone} onChange={change('phone')} /></label>
            <label>City<input autoComplete="address-level2" required minLength={2} maxLength={60} value={form.city} onChange={change('city')} /></label>
          </div>
        </>}
        <label>Password<span className="input-password"><input required minLength={8} type={show ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'}
          value={form.password} onChange={change('password')} /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}><Eye size={18} /></button></span></label>
        {register && <label>Confirm password<input required type={show ? 'text' : 'password'} autoComplete="new-password" value={form.confirm} onChange={change('confirm')} /></label>}
        {error && <p className="error-line" role="alert">{error}</p>}
        <button type="submit" className="btn btn-coral btn-block" disabled={busy}>
          {busy ? <><LoaderCircle className="spin" size={18} aria-hidden="true" /> {application ? 'Submitting application…' : 'Please wait…'}</> :
            <>{application ? 'Submit organiser application' : register ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></>}
        </button>
      </form>
      {hosting && !register && <button type="button" className="btn btn-muted btn-block organizer-signup-cta" onClick={() => nav(registerPath)}>
        Create Organiser Account <ArrowRight size={17} />
      </button>}
      </>}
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
