import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import StaffManagement from './pages/StaffManagement';
import Dashboard from './pages/Dashboard';
import MenuManagement from './pages/MenuManagement';
import TableManagement from './pages/TableManagement';
import Parcel from './pages/Parcel';
import CustomerMenu from './pages/CustomerMenu';
import KOT from './pages/KOT';
import Billing from './pages/Billing';
import StaffTableOrder from './pages/StaffTableOrder';
import Reports from './pages/Reports';
import Customers from './pages/Customers';
import WhatsAppSettings from './pages/WhatsAppSettings';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  if (!token || !userStr) return <Navigate to="/login" />;

  const user = JSON.parse(userStr);
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'superadmin') return <Navigate to="/superadmin" />;
    return <Navigate to="/dashboard" />;
  }

  return children;
};

export default function App() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CustomerMenu />} />
        <Route path="/login" element={<Login />} />

        <Route path="/superadmin" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminDashboard /></ProtectedRoute>} />

        <Route path="/staff-management" element={<ProtectedRoute allowedRoles={['admin', 'manager']}><StaffManagement /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'manager', 'staff', 'kitchen']}><Dashboard /></ProtectedRoute>} />
        <Route path="/menu-management" element={<ProtectedRoute allowedRoles={['admin', 'manager']}><MenuManagement /></ProtectedRoute>} />
        <Route path="/tables" element={<ProtectedRoute allowedRoles={['admin', 'manager', 'staff']}><TableManagement /></ProtectedRoute>} />
        <Route path="/parcel" element={<ProtectedRoute allowedRoles={['admin', 'manager', 'staff']}><Parcel /></ProtectedRoute>} />
        <Route path="/kot" element={<ProtectedRoute allowedRoles={['admin', 'manager', 'kitchen']}><KOT /></ProtectedRoute>} />
        <Route path="/billing" element={<ProtectedRoute allowedRoles={['admin', 'manager', 'staff']}><Billing /></ProtectedRoute>} />
        <Route path="/table-order/:tableId" element={<ProtectedRoute allowedRoles={['admin', 'manager', 'staff']}><StaffTableOrder /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute allowedRoles={['admin', 'manager']}><Reports /></ProtectedRoute>} />
        <Route path="/customers" element={<ProtectedRoute allowedRoles={['admin', 'manager']}><Customers /></ProtectedRoute>} />
        <Route path="/whatsapp-settings" element={<ProtectedRoute allowedRoles={['admin', 'manager']}><WhatsAppSettings /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to={user ? (user.role === 'superadmin' ? "/superadmin" : "/dashboard") : "/login"} />} />
      </Routes>
    </BrowserRouter>
  );
}
