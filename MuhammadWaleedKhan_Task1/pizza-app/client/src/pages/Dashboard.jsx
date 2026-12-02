import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export const STEPS = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export function Tracker({ status }) {
  const at = STEPS.indexOf(status);
  return (
    <ol className="tracker">
      {STEPS.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}>{s}</li>)}
    </ol>
  );
}

export default function Dashboard() {
  const nav = useNavigate();
  const [pizzas, setPizzas] = useState([]);
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => { api('/pizzas').then(setPizzas).catch((e) => setErr(e.message)); }, []);
  useEffect(() => {
    const load = () => api('/orders/mine').then(setOrders).catch(() => {});
    load();
    const t = setInterval(load, 5000); // polling: status changes by admin appear within 5s
    return () => clearInterval(t);
  }, []);

  const order = (p) => nav('/summary', { state: { pizzaName: p.name, base: p.base._id, sauce: p.sauce._id, cheese: p.cheese._id, veggies: p.veggies.map((v) => v._id) } });

  return (
    <>
      <h1>Pick a pizza</h1>
      {err && <p className="msg error">{err}</p>}
      <div className="grid">
        {pizzas.map((p) => (
          <article className="card" key={p._id}>
            <div className="emoji">{p.emoji}</div>
            <h3>{p.name}</h3>
            <p className="muted">{p.description}</p>
            <div className="row"><b>₹{p.price}</b><button className="btn" onClick={() => order(p)}>Order</button></div>
          </article>
        ))}
        <article className="card build">
          <div className="emoji">🧑‍🍳</div>
          <h3>Build your own</h3>
          <p className="muted">Choose the base, sauce, cheese and veggies yourself.</p>
          <button className="btn dark" onClick={() => nav('/build')}>Start building</button>
        </article>
      </div>

      <h2>Your orders</h2>
      {orders.length === 0 && <p className="empty">No orders yet. Pick a pizza above to place your first one.</p>}
      {orders.map((o) => (
        <div className="card order" key={o._id}>
          <div className="row"><h3>{o.pizzaName}</h3><b>₹{o.amount}</b></div>
          <p className="muted">{o.summary}</p>
          <Tracker status={o.status} />
          <small className="muted">Placed {new Date(o.createdAt).toLocaleString()}</small>
        </div>
      ))}
    </>
  );
}
