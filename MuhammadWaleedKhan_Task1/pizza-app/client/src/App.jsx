import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { session } from './api.js';
import { Login, Register, Verify, Forgot, Reset, AdminLogin } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { Builder, Summary } from './pages/Builder.jsx';
import Admin from './pages/Admin.jsx';

function Nav() {
  const nav = useNavigate();
  const user = session.user;
  const logout = () => { session.clear(); nav(user?.role === 'admin' ? '/admin/login' : '/login'); };
  return (
    <header className="nav">
      <Link to="/" className="brand">Pizza Palace</Link>
      <nav>
        {user?.role === 'user' && (<><Link to="/dashboard">Menu & orders</Link><Link to="/build">Build a pizza</Link></>)}
        {user?.role === 'admin' && <Link to="/admin">Admin panel</Link>}
        {user ? <button className="link" onClick={logout}>Log out ({user.name})</button> : <Link to="/login">Log in</Link>}
      </nav>
    </header>
  );
}

const Guard = ({ role, children }) => {
  const u = session.user;
  if (!session.token || !u) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />;
  if (u.role !== role) return <Navigate to={u.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return children;
};
const Home = () => {
  const u = session.user;
  return <Navigate to={u ? (u.role === 'admin' ? '/admin' : '/dashboard') : '/login'} replace />;
};

export default function App() {
  return (
    <>
      <Nav />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify/:token" element={<Verify />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/reset/:token" element={<Reset />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/dashboard" element={<Guard role="user"><Dashboard /></Guard>} />
          <Route path="/build" element={<Guard role="user"><Builder /></Guard>} />
          <Route path="/summary" element={<Guard role="user"><Summary /></Guard>} />
          <Route path="/admin" element={<Guard role="admin"><Admin /></Guard>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
