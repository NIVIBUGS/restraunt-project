import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function SuperAdminDashboard() {
  const [restaurants, setRestaurants] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    restaurantName: '', ownerName: '', email: '', password: '', phone: ''
  });

  const fetchRestaurants = async () => {
    try {
      const res = await axiosInstance.get('/auth/users');
      setRestaurants(res.data.filter(u => u.role === 'admin'));
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/auth/register-restaurant', formData);
      alert('Restaurant and Admin created successfully!');
      setFormData({ restaurantName: '', ownerName: '', email: '', password: '', phone: '' });
      setShowModal(false);
      fetchRestaurants();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to create restaurant');
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900">Platform Management</h1>
            <p className="text-slate-500 font-medium mt-1">Super Admin Dashboard</p>
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-md"
          >
            + Add New Restaurant
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-sm font-bold text-slate-700 uppercase tracking-wider">
                <th className="p-4">Owner Name</th>
                <th className="p-4">Email (Admin ID)</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {restaurants.map(admin => (
                <tr key={admin._id} className="border-b border-slate-100 hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-900">{admin.name}</td>
                  <td className="p-4 text-slate-600 font-medium">{admin.email}</td>
                  <td className="p-4 text-slate-600 font-medium">{admin.phone || 'N/A'}</td>
                  <td className="p-4">
                    <span className="px-3 py-1 bg-green-100 text-green-700 font-bold text-xs rounded-full uppercase tracking-wider">
                      Active
                    </span>
                  </td>
                </tr>
              ))}
              {restaurants.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-slate-500 font-medium">
                    No restaurants registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-[slideUp_0.3s_ease-out]">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="text-xl font-black text-slate-900">Create New Restaurant</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
              </div>
              <form onSubmit={handleRegister} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Restaurant Name</label>
                    <input type="text" value={formData.restaurantName} onChange={(e) => setFormData({...formData, restaurantName: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Owner Name</label>
                    <input type="text" value={formData.ownerName} onChange={(e) => setFormData({...formData, ownerName: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Email (Admin Login ID)</label>
                  <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
                    <input type="text" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Initial Password</label>
                    <input type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 p-3 rounded-xl font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
                  <button type="submit" className="flex-1 bg-slate-900 text-white p-3 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-md">Create Restaurant</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
