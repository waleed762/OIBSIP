import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { STEPS } from './Dashboard.jsx';

const LABEL = { base: 'Pizza bases', sauce: 'Sauces', cheese: 'Cheeses', veggie: 'Vegetables' };

function Inventory() {
  const [items, setItems] = useState([]);
  const [edit, setEdit] = useState({});
  const [msg, setMsg] = useState(null);
  const load = () => api('/admin/inventory').then(setItems).catch((e) => setMsg({ type: 'error', text: e.message }));
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);

  const val = (i, k) => (edit[i._id]?.[k] ?? i[k]);
  const change = (i, k, v) => setEdit({ ...edit, [i._id]: { ...edit[i._id], [k]: v } });
  const save = async (i) => {
    const e = edit[i._id]; if (!e) return;
    try {
      await api(`/admin/inventory/${i._id}`, { method: 'PUT', body: e });
      const { [i._id]: _, ...rest } = edit; setEdit(rest); setMsg({ type: 'ok', text: `${i.name} updated.` }); load();
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  return (
    <>
      {msg && <p className={`msg ${msg.type}`}>{msg.text}</p>}
      {Object.keys(LABEL).map((cat) => (
        <div className="card" key={cat}>
          <h3>{LABEL[cat]}</h3>
          <div className="scroll">
            <table className="table">
              <thead><tr><th>Item</th><th>In stock</th><th>Alert below</th><th></th></tr></thead>
              <tbody>
                {items.filter((i) => i.category === cat).map((i) => (
                  <tr key={i._id} className={i.stock < i.threshold ? 'low' : ''}>
                    <td>{i.name}{i.stock < i.threshold && <span className="badge">Low</span>}</td>
                    <td><input type="number" min="0" value={val(i, 'stock')} onChange={(e) => change(i, 'stock', e.target.value)} /></td>
                    <td><input type="number" min="0" value={val(i, 'threshold')} onChange={(e) => change(i, 'threshold', e.target.value)} /></td>
                    <td><button className="btn small" disabled={!edit[i._id]} onClick={() => save(i)}>Save</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const load = () => api('/admin/orders').then(setOrders).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const setStatus = async (id, status) => { await api(`/admin/orders/${id}/status`, { method: 'PUT', body: { status } }); load(); };

  if (!orders.length) return <p className="empty">No paid orders yet. New orders appear here automatically.</p>;
  return orders.map((o) => (
    <div className="card order" key={o._id}>
      <div className="row"><h3>{o.pizzaName} · ₹{o.amount}</h3>
        <select value={o.status} onChange={(e) => setStatus(o._id, e.target.value)}>{STEPS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <p className="muted">{o.summary}</p>
      <small className="muted">{o.user?.name} ({o.user?.email}) · {new Date(o.createdAt).toLocaleString()}</small>
    </div>
  ));
}

export default function Admin() {
  const [tab, setTab] = useState('orders');
  return (
    <>
      <h1>Admin panel</h1>
      <div className="tabs">
        <button className={tab === 'orders' ? 'on' : ''} onClick={() => setTab('orders')}>Orders</button>
        <button className={tab === 'inventory' ? 'on' : ''} onClick={() => setTab('inventory')}>Inventory</button>
      </div>
      {tab === 'orders' ? <Orders /> : <Inventory />}
    </>
  );
}
