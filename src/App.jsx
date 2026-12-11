// All pages of the site.
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth';
import AppLayout from './components/AppLayout';
import Loading from './components/Loading';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Receipts from './pages/Receipts';
import Reservations from './pages/Reservations';
import ReservationDetail from './pages/ReservationDetail';
import Nights from './pages/Nights';
import Settings from './pages/Settings';
import Users from './pages/Users';
import DoorScan from './pages/DoorScan';
import DoorTonight from './pages/DoorTonight';
import Ticket from './pages/Ticket';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Loading full />;

  const home = user?.role === 'admin' ? '/' : '/door/scan';

  return (
    <Routes>
      {/* Ticket page is open for everybody (customer sees read-only, staff sees check-in) */}
      <Route path="/t/:token" element={<Ticket />} />
      <Route path="/login" element={user ? <Navigate to={home} /> : <Login />} />
      <Route path="*" element={user ? <Panel home={home} /> : <Navigate to="/login" />} />
    </Routes>
  );
}

function Panel({ home }) {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';

  return (
    <AppLayout>
      <Routes>
        {isAdmin && (
          <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/receipts" element={<Receipts />} />
            <Route path="/reservations" element={<Reservations />} />
            <Route path="/reservations/:id" element={<ReservationDetail />} />
            <Route path="/nights" element={<Nights />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/users" element={<Users />} />
          </>
        )}
        <Route path="/door/scan" element={<DoorScan />} />
        <Route path="/door/tonight" element={<DoorTonight />} />
        <Route path="*" element={<Navigate to={home} />} />
      </Routes>
    </AppLayout>
  );
}
