import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const STEP_META = [
  { key: 'bases', title: 'Choose your base', field: 'base' },
  { key: 'sauces', title: 'Choose your sauce', field: 'sauce' },
  { key: 'cheeses', title: 'Choose your cheese', field: 'cheese' },
  { key: 'veggies', title: 'Choose your vegetables', field: 'veggies', multi: true },
];

export function Builder() {
  const nav = useNavigate();
  const [cat, setCat] = useState(null);
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState({ base: null, sauce: null, cheese: null, veggies: [] });
  const [err, setErr] = useState('');
  useEffect(() => { api('/catalog').then(setCat).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="msg error">{err}</p>;
  if (!cat) return <p className="muted">Loading ingredients…</p>;

  const m = STEP_META[step];
  const pick = (id) => setSel((s) => m.multi
    ? { ...s, veggies: s.veggies.includes(id) ? s.veggies.filter((x) => x !== id) : [...s.veggies, id] }
    : { ...s, [m.field]: id });
  const isOn = (id) => (m.multi ? sel.veggies.includes(id) : sel[m.field] === id);
  const canNext = m.multi ? true : !!sel[m.field];

  return (
    <section className="card">
      <p className="muted">Step {step + 1} of 4</p>
      <h1>{m.title}</h1>
      {m.multi && <p className="muted">Pick as many as you like (optional).</p>}
      <div className="grid chips">
        {cat[m.key].map((i) => (
          <button key={i._id} type="button" className={`chip ${isOn(i._id) ? 'on' : ''}`} onClick={() => pick(i._id)}>
            <span>{i.name}</span><small>₹{i.price}</small>
          </button>
        ))}
        {cat[m.key].length === 0 && <p className="empty">Everything in this category is out of stock right now.</p>}
      </div>
      <div className="row">
        <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        {step < 3
          ? <button className="btn" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button>
          : <button className="btn" onClick={() => nav('/summary', { state: { pizzaName: 'Custom Pizza', ...sel } })}>Review order</button>}
      </div>
    </section>
  );
}

export function Summary() {
  const { state } = useLocation();
  const nav = useNavigate();
  const [cat, setCat] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!state) nav('/dashboard', { replace: true }); else api('/catalog').then(setCat).catch((e) => setMsg({ type: 'error', text: e.message })); }, []);
  if (!state || !cat) return <p className="muted">Loading…</p>;

  const all = [...cat.bases, ...cat.sauces, ...cat.cheeses, ...cat.veggies];
  const find = (id) => all.find((i) => i._id === id);
  const lines = [['Base', find(state.base)], ['Sauce', find(state.sauce)], ['Cheese', find(state.cheese)], ...(state.veggies || []).map((v) => ['Veggie', find(v)])];
  const missing = lines.some(([, i]) => !i);
  const total = lines.reduce((s, [, i]) => s + (i ? i.price : 0), 0);

  const pay = async () => {
    setBusy(true); setMsg(null);
    try {
      const o = await api('/orders/create', { method: 'POST', body: state });
      const rz = new window.Razorpay({
        key: o.key, amount: o.amount * 100, currency: 'INR', name: 'Pizza Palace', description: state.pizzaName, order_id: o.razorpayOrderId,
        theme: { color: '#C8321F' },
        handler: async (r) => {
          try { await api('/orders/verify', { method: 'POST', body: { orderId: o.orderId, ...r } }); nav('/dashboard'); }
          catch (e) { setMsg({ type: 'error', text: e.message }); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.open();
    } catch (e) { setMsg({ type: 'error', text: e.message }); setBusy(false); }
  };

  return (
    <section className="card narrow">
      <h1>Order summary</h1>
      <h3>{state.pizzaName}</h3>
      <table className="table">
        <tbody>
          {lines.map(([label, i], k) => <tr key={k}><td>{label}</td><td>{i ? i.name : 'No longer available'}</td><td>{i ? `₹${i.price}` : ''}</td></tr>)}
          <tr className="total"><td colSpan="2">Total</td><td>₹{total}</td></tr>
        </tbody>
      </table>
      {missing && <p className="msg error">An ingredient is out of stock. Go back and choose another.</p>}
      {msg && <p className={`msg ${msg.type}`}>{msg.text}</p>}
      <div className="row">
        <button className="btn ghost" onClick={() => nav(-1)}>Back</button>
        <button className="btn" disabled={busy || missing} onClick={pay}>{busy ? 'Opening payment…' : `Pay ₹${total}`}</button>
      </div>
      <p className="muted">Test mode: choose “Success” on the Razorpay window to confirm the order.</p>
    </section>
  );
}
