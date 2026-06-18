import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';
import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [stats, setStats] = useState({
    activeTables: 0,
    activeOrders: 0,
    totalMenus: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [tables, orders, menus, statsRes] = await Promise.all([
          axiosInstance.get('/table'),
          axiosInstance.get('/order/active'),
          axiosInstance.get('/menu'),
          (user?.role === 'admin' || user?.role === 'manager') 
            ? axiosInstance.get('/order/dashboard-stats') 
            : Promise.resolve({ data: null })
        ]);
        const menusData = menus.data.menus || menus.data;
        
        setStats({
          activeTables: tables.data.filter(t => t.status === 'occupied').length,
          activeOrders: orders.data.length,
          totalMenus: menusData.filter(m => m.isAvailable).length,
          revenueToday: statsRes.data?.revenueToday || 0,
          ordersToday: statsRes.data?.totalOrdersToday || 0,
          hourlyData: statsRes.data?.hourlyData || []
        });
      } catch (error) {
        console.error('Error fetching stats', error);
      }
    };
    fetchStats();
  }, [user]);

  return (
    <Layout>
      <div className="mb-8 border-b border-gray-200 pb-6">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-gray-500 mt-2 font-medium">Welcome back, {user?.name} 👋</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Active Tables</p>
            <h3 className="text-4xl font-black text-slate-900">{stats.activeTables}</h3>
          </div>
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-2xl">🪑</div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Active Orders</p>
            <h3 className="text-4xl font-black text-slate-900">{stats.activeOrders}</h3>
          </div>
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-2xl">🛍️</div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-1">Today's Revenue</p>
            <h3 className="text-4xl font-black text-slate-900">₹{stats.revenueToday || 0}</h3>
          </div>
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-2xl">💰</div>
        </div>
      </div>

      {(user?.role === 'admin' || user?.role === 'manager') && stats.hourlyData?.length > 0 && (
        <div className="mt-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Today's Revenue Trend</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.hourlyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dx={-10} tickFormatter={(value) => `₹${value}`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                  formatter={(value) => [`₹${value}`, 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link to="/tables" className="bg-slate-900 text-white p-6 rounded-2xl hover:bg-slate-800 transition-colors group relative overflow-hidden">
          <h3 className="text-xl font-bold mb-2">Manage Tables</h3>
          <p className="text-slate-400">View and update table status</p>
          <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-4 group-hover:translate-x-0 duration-300">
            ➔
          </div>
        </Link>
        <Link to="/parcel" className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-slate-300 hover:shadow-md transition-all group relative overflow-hidden">
          <h3 className="text-xl font-bold text-slate-900 mb-2">POS / Take Order</h3>
          <p className="text-slate-500">Create new parcel orders</p>
          <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-4 group-hover:translate-x-0 duration-300 text-slate-900">
            ➔
          </div>
        </Link>
      </div>
    </Layout>
  );
}
