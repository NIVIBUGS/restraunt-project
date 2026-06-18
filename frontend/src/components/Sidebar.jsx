import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: '📊' },
    { name: 'POS / Take Order', path: '/parcel', icon: '🛍️' },
    { name: 'Table Management', path: '/tables', icon: '🪑' },
    { name: 'Kitchen (KOT)', path: '/kot', icon: '🍳' },
    { name: 'Billing', path: '/billing', icon: '🧾' },
  ];

  if (user?.role === 'admin' || user?.role === 'manager') {
    navItems.splice(1, 0, { name: 'Menu Management', path: '/menu-management', icon: '📋' });
    navItems.push({ name: 'Staff Management', path: '/staff-management', icon: '👥' });
    navItems.push({ name: 'WhatsApp Settings', path: '/whatsapp-settings', icon: '💬' });
  }

  return (
    <div className="w-64 bg-slate-900 text-white min-h-screen flex flex-col border-r border-slate-800 print:hidden">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 bg-white text-slate-900 rounded-lg flex items-center justify-center font-bold">H</div>
          <h2 className="text-xl font-bold tracking-wider text-white">HOTEL QUAN</h2>
        </div>
        <p className="text-xs text-slate-400 mt-2 uppercase tracking-wider font-semibold">Role: <span className="text-white bg-slate-800 px-2 py-1 rounded">{user?.role || 'Staff'}</span></p>
      </div>

      <nav className="flex-1 mt-6 px-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center p-3 rounded-lg font-medium transition-all duration-200 ${
                    isActive 
                      ? 'bg-slate-800 text-white shadow-sm border border-slate-700' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <span className="mr-3 text-lg opacity-80">{item.icon}</span>
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-slate-800">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center p-3 text-sm font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-red-900/40 hover:border-red-800/50 rounded-lg transition border border-transparent"
        >
          <span className="mr-2">🚪</span> Logout
        </button>
      </div>
    </div>
  );
}
