import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, session } from '../api.js';

function useForm(initial) {
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState(null); // {type, text}
  const bind = (k) => ({ value: v[k], onChange: (e) => setV({ ...v, [k]: e.target.value }) });
  return { v, bind, msg, setMsg };
}
const Msg = ({ m }) => m && <p className={`msg ${m.type}`}>{m.text}</p>;
const Card = ({ title, children }) => <section className="card narrow"><h1>{title}</h1>{children}</section>;

export function Login() {
  const nav = useNavigate();
  const f = useForm({ email: '', password: '' });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.v.email || !f.v.password) return f.setMsg({ type: 'error', text: 'Enter your email and password.' });
    try { const d = await api('/auth/login', { method: 'POST', body: f.v }); session.set(d.token, d.user); nav('/dashboard'); }
    catch (err) { f.setMsg({ type: 'error', text: err.message }); }
  };
  return (
    <Card title="Log in">
      <form onSubmit={submit}>
        <label>Email<input type="email" {...f.bind('email')} /></label>
        <label>Password<input type="password" {...f.bind('password')} /></label>
        <Msg m={f.msg} />
        <button className="btn">Log in</button>
      </form>
      <p className="muted"><Link to="/forgot">Forgot password?</Link> · <Link to="/register">Create an account</Link></p>
    </Card>
  );
}

export function Register() {
  const f = useForm({ name: '', email: '', password: '' });
  const submit = async (e) => {
    e.preventDefault();
    const { name, email, password } = f.v;
    if (!name || !email || !password) return f.setMsg({ type: 'error', text: 'Fill in every field.' });
    if (password.length < 8 || !/\d/.test(password)) return f.setMsg({ type: 'error', text: 'Password needs 8+ characters and at least 1 number.' });
    try { const d = await api('/auth/register', { method: 'POST', body: f.v }); f.setMsg({ type: 'ok', text: d.message }); }
    catch (err) { f.setMsg({ type: 'error', text: err.message }); }
  };
  return (
    <Card title="Create your account">
      <form onSubmit={submit}>
        <label>Name<input {...f.bind('name')} /></label>
        <label>Email<input type="email" {...f.bind('email')} /></label>
        <label>Password<input type="password" {...f.bind('password')} /></label>
        <Msg m={f.msg} />
        <button className="btn">Register</button>
      </form>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </Card>
  );
}

export function Verify() {
  const { token } = useParams();
  const [m, setM] = useState({ type: 'ok', text: 'Verifying your email…' });
  useEffect(() => {
    api('/auth/verify', { method: 'POST', body: { token } })
      .then((d) => setM({ type: 'ok', text: d.message }))
      .catch((e) => setM({ type: 'error', text: e.message }));
  }, [token]);
  return <Card title="Email verification"><Msg m={m} /><Link className="btn" to="/login">Go to log in</Link></Card>;
}

export function Forgot() {
  const f = useForm({ email: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { const d = await api('/auth/forgot', { method: 'POST', body: f.v }); f.setMsg({ type: 'ok', text: d.message }); }
    catch (err) { f.setMsg({ type: 'error', text: err.message }); }
  };
  return (
    <Card title="Reset your password">
      <form onSubmit={submit}>
        <label>Email<input type="email" required {...f.bind('email')} /></label>
        <Msg m={f.msg} />
        <button className="btn">Send reset link</button>
      </form>
    </Card>
  );
}

export function Reset() {
  const { token } = useParams();
  const nav = useNavigate();
  const f = useForm({ password: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { await api('/auth/reset', { method: 'POST', body: { token, password: f.v.password } }); nav('/login'); }
    catch (err) { f.setMsg({ type: 'error', text: err.message }); }
  };
  return (
    <Card title="Choose a new password">
      <form onSubmit={submit}>
        <label>New password<input type="password" {...f.bind('password')} /></label>
        <Msg m={f.msg} />
        <button className="btn">Save password</button>
      </form>
    </Card>
  );
}

export function AdminLogin() {
  const nav = useNavigate();
  const f = useForm({ email: '', password: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { const d = await api('/auth/admin-login', { method: 'POST', body: f.v }); session.set(d.token, d.user); nav('/admin'); }
    catch (err) { f.setMsg({ type: 'error', text: err.message }); }
  };
  return (
    <Card title="Admin log in">
      <form onSubmit={submit}>
        <label>Admin email<input type="email" {...f.bind('email')} /></label>
        <label>Password<input type="password" {...f.bind('password')} /></label>
        <Msg m={f.msg} />
        <button className="btn dark">Log in as admin</button>
      </form>
    </Card>
  );
}
