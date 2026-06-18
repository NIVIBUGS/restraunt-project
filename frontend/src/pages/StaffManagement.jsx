import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function StaffManagement() {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'staff', phone: ''
  });

  const fetchUsers = async () => {
    try {
      const res = await axiosInstance.get('/auth/users');
      setUsers(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditId(user._id);
      setFormData({
        name: user.name,
        email: user.email,
        password: '', // Blank password implies no change
        role: user.role,
        phone: user.phone || ''
      });
    } else {
      setEditId(null);
      setFormData({ name: '', email: '', password: '', role: 'staff', phone: '' });
    }
    setShowModal(true);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axiosInstance.put(`/auth/users/${editId}`, formData);
        alert('Staff member updated successfully!');
      } else {
        await axiosInstance.post('/auth/add-user', formData);
        alert('Staff member added successfully!');
      }
      setShowModal(false);
      fetchUsers();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save staff');
    }
  };

  const handleToggleStatus = async (user) => {
    const action = user.isActive === false ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${action} this account?`)) return;

    try {
      await axiosInstance.put(`/auth/users/${user._id}/status`);
      fetchUsers();
    } catch (error) {
      alert(error.response?.data?.message || `Failed to ${action} account`);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'manager': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'kitchen': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Staff Management</h1>
          <p className="text-gray-500 mt-2 font-medium">Manage your restaurant staff and access roles</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md"
        >
          + Add Staff
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm tracking-wider uppercase">
              <th className="p-4 font-bold">Staff ID</th>
              <th className="p-4 font-bold">Name</th>
              <th className="p-4 font-bold">Email</th>
              <th className="p-4 font-bold">Role</th>
              <th className="p-4 font-bold">Status</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user._id} className={`hover:bg-slate-50 transition-colors ${user.isActive === false ? 'opacity-60 bg-slate-50' : ''}`}>
                <td className="p-4 font-mono font-bold text-slate-500">#{user._id.slice(-6).toUpperCase()}</td>
                <td className="p-4">
                  <div className={`font-bold ${user.isActive === false ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{user.name}</div>
                </td>
                <td className="p-4 text-sm font-medium text-slate-500">
                  {user.email}
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${getRoleBadgeColor(user.role)}`}>
                    {user.role}
                  </span>
                </td>
                <td className="p-4">
                  {user.isActive === false ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-red-100 text-red-800 border border-red-200">Deactivated</span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-green-100 text-green-800 border border-green-200">Active</span>
                  )}
                </td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => handleOpenModal(user)}
                      disabled={user.email === 'admin@quan.com'}
                      className={`px-3 py-1.5 font-bold text-sm rounded-lg transition-colors ${user.email === 'admin@quan.com' ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                      title={user.email === 'admin@quan.com' ? 'Super Admin cannot be edited' : ''}
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleToggleStatus(user)}
                      disabled={user.email === 'admin@quan.com'}
                      className={`px-3 py-1.5 font-bold text-sm rounded-lg transition-colors ${
                        user.email === 'admin@quan.com' 
                          ? 'bg-slate-50 text-slate-400 cursor-not-allowed' 
                          : user.isActive === false 
                            ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                            : 'bg-red-50 text-red-600 hover:bg-red-100'
                      }`}
                      title={user.email === 'admin@quan.com' ? 'Super Admin cannot be deactivated' : ''}
                    >
                      {user.isActive === false ? 'Activate' : 'Deactivate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-500 font-medium">No staff members found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100">
            <div className="mb-6">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">{editId ? 'Edit Staff' : 'Add New Staff'}</h2>
              <p className="text-sm font-medium text-slate-500 mt-1">
                {editId ? 'Update staff member details' : 'Fill out the details to create a new account'}
              </p>
            </div>
            
            <form onSubmit={handleSaveStaff} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
                  <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Phone</label>
                  <input type="text" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Password {editId && <span className="font-normal text-slate-400">(Leave blank to keep)</span>}
                  </label>
                  <input 
                    type="password" 
                    value={formData.password} 
                    onChange={(e) => setFormData({...formData, password: e.target.value})} 
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" 
                    required={!editId} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Role</label>
                  <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50 font-medium appearance-none">
                    <option value="staff">Staff</option>
                    <option value="kitchen">Kitchen</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 mt-8 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-slate-100 text-slate-700 p-3 rounded-xl font-bold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 bg-slate-900 text-white p-3 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md">
                  {editId ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
