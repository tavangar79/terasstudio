// All pages of the site and the side menu.
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Button, Layout, Menu, Spin } from 'antd';
import {
  DashboardOutlined,
  FileImageOutlined,
  UnorderedListOutlined,
  CalendarOutlined,
  SettingOutlined,
  TeamOutlined,
  ScanOutlined,
  LoginOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useAuth } from './auth';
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

// Menu items. `roles` = who can see it.
const MENU = [
  { key: '/', icon: <DashboardOutlined />, label: 'داشبورد', roles: ['admin'] },
  { key: '/receipts', icon: <FileImageOutlined />, label: 'رسیدها', roles: ['admin'] },
  { key: '/reservations', icon: <UnorderedListOutlined />, label: 'رزروها', roles: ['admin'] },
  { key: '/door/scan', icon: <ScanOutlined />, label: 'اسکن QR', roles: ['admin', 'door'] },
  { key: '/door/tonight', icon: <LoginOutlined />, label: 'ورودی امشب', roles: ['admin', 'door'] },
  { key: '/nights', icon: <CalendarOutlined />, label: 'شب‌ها', roles: ['admin'] },
  { key: '/settings', icon: <SettingOutlined />, label: 'تنظیمات', roles: ['admin'] },
  { key: '/users', icon: <TeamOutlined />, label: 'کاربران', roles: ['admin'] },
];

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <Spin size="large" style={{ display: 'block', marginTop: 100 }} />;

  return (
    <Routes>
      {/* Ticket page is open for everybody (customer sees read-only, staff sees check-in) */}
      <Route path="/t/:token" element={<Ticket />} />
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/' : '/door/scan'} /> : <Login />} />

      {!user ? (
        <Route path="*" element={<Navigate to="/login" />} />
      ) : (
        <Route path="*" element={<PanelLayout />} />
      )}
    </Routes>
  );
}

function PanelLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user.role === 'admin';
  const items = MENU.filter((m) => m.roles.includes(user.role)).map(({ roles, ...item }) => item);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider breakpoint="md" collapsedWidth={0} theme="light">
        <div style={{ padding: 16, fontWeight: 700, fontSize: 18 }}>🍉 رزرو یلدا</div>
        <Menu mode="inline" selectedKeys={[location.pathname]} items={items} onClick={(e) => navigate(e.key)} />
        <div style={{ padding: 16 }}>
          <div style={{ marginBottom: 8, color: '#888' }}>
            {user.username} ({isAdmin ? 'مدیر' : 'درب ورودی'})
          </div>
          <Button icon={<LogoutOutlined />} onClick={logout} block>
            خروج
          </Button>
        </div>
      </Layout.Sider>

      <Layout.Content style={{ padding: 16 }}>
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
          <Route path="*" element={<Navigate to={isAdmin ? '/' : '/door/scan'} />} />
        </Routes>
      </Layout.Content>
    </Layout>
  );
}
