import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Menu, Search, Phone, BookOpen, Store, 
  Printer, LayoutGrid, ConciergeBell, FileText, 
  Timer, Bell, Users, Power, MessageCircle, UserCircle
} from 'lucide-react';

export default function TopNavbar() {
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
    { name: 'Menu', path: '/menu-management', icon: BookOpen },
    { name: 'POS', path: '/parcel', icon: Store },
    { name: 'Billing', path: '/billing', icon: Printer },
    { name: 'Dashboard', path: '/dashboard', icon: LayoutGrid },
    { name: 'Tables', path: '/tables', icon: ConciergeBell },
    { name: 'KOT', path: '/kot', icon: FileText },
  ];

  if (user?.role === 'admin' || user?.role === 'manager') {
    navItems.push({ name: 'Staff', path: '/staff-management', icon: Users });
    navItems.push({ name: 'Customers', path: '/customers', icon: UserCircle });
    navItems.push({ name: 'WhatsApp', path: '/whatsapp-settings', icon: MessageCircle });
  }

  return (
    <div className="h-[60px] bg-white border-b border-gray-200 flex items-center justify-between px-4 shadow-sm z-50 print:hidden relative w-full shrink-0">
      {/* Left Section */}
      <div className="flex items-center gap-4 h-full">
        <button className="p-2 hover:bg-gray-100 rounded-md transition-colors text-gray-700">
          <Menu size={24} />
        </button>
        
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-red-600 text-white rounded flex items-center justify-center font-bold text-lg">H</div>
          <span className="text-red-600 font-bold text-xl tracking-tight hidden md:block">HotelQuan</span> 
        </div>

        <Link 
          to="/parcel" 
          className="ml-4 bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded text-sm font-bold shadow-sm transition-colors"
        >
          New Order
        </Link>

        <div className="ml-2 relative hidden lg:block">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={16} className="text-gray-400" />
          </div>
          <input 
            type="text" 
            placeholder="Bill No" 
            className="pl-9 pr-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 w-48"
          />
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-1 h-full">
        <div className="hidden xl:flex items-center gap-2 mr-4 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors">
          <div className="w-6 h-6 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
            <Phone size={14} />
          </div>
          <div className="flex flex-col leading-none text-left">
            <span className="text-[9px] text-gray-500 uppercase font-bold">Call For Support</span>
            <span className="font-bold text-gray-800">9099912483</span>
          </div>
        </div>

        <div className="flex items-center h-full">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                title={item.name}
                className={`px-3.5 h-full transition-colors flex items-center justify-center relative ${
                  isActive ? 'text-red-600 bg-red-50/50' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600" />
                )}
              </Link>
            );
          })}
          
          <button className="px-3.5 h-full text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors flex items-center justify-center">
            <Timer size={20} strokeWidth={2} />
          </button>
          <button className="px-3.5 h-full text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors flex items-center justify-center">
            <Bell size={20} strokeWidth={2} />
          </button>

          <button 
            onClick={handleLogout}
            title="Logout"
            className="px-3.5 h-full ml-1 text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors flex items-center justify-center"
          >
            <Power size={20} strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}
