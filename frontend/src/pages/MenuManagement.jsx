import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function MenuManagement() {
  const [menus, setMenus] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalItems: 0 });
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [newMenu, setNewMenu] = useState({ name: '', category: '', price: '', videoUrl: '', itemCode: '', isAvailable: true, trackInventory: false, currentStock: 0 });

  const fetchMenus = async (page = pagination.page) => {
    try {
      const res = await axiosInstance.get(`/menu?page=${page}&limit=${pagination.limit}`);
      setMenus(res.data.menus || res.data);
      if (res.data.totalPages) {
        setPagination(prev => ({ ...prev, page: res.data.currentPage, totalPages: res.data.totalPages, totalItems: res.data.totalItems }));
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axiosInstance.put(`/menu/${editId}`, newMenu);
      } else {
        await axiosInstance.post('/menu', newMenu);
      }
      setShowModal(false);
      setEditId(null);
      setNewMenu({ name: '', category: '', price: '', videoUrl: '', itemCode: '', isAvailable: true, trackInventory: false, currentStock: 0 });
      fetchMenus(pagination.page);
    } catch (error) {
      alert(error.response?.data?.message || 'Error saving menu item');
    }
  };

  const handleEdit = (menu) => {
    setNewMenu(menu);
    setEditId(menu._id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await axiosInstance.delete(`/menu/${id}`);
        fetchMenus();
      } catch (error) {
        alert('Error deleting item');
      }
    }
  };

  const toggleAvailability = async (id, currentStatus) => {
    try {
      await axiosInstance.put(`/menu/${id}`, { isAvailable: !currentStatus });
      fetchMenus();
    } catch (error) {
      alert('Error updating status');
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Menu Management</h1>
          <p className="text-gray-500 mt-2 font-medium">Add, update or remove items from your menu</p>
        </div>
        <button 
          onClick={() => {
            setEditId(null);
            setNewMenu({ name: '', category: '', price: '', videoUrl: '', itemCode: '', isAvailable: true, trackInventory: false, currentStock: 0 });
            setShowModal(true);
          }}
          className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md"
        >
          + Add Item
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm tracking-wider uppercase">
              <th className="p-4 font-bold">Code</th>
              <th className="p-4 font-bold">Item Name</th>
              <th className="p-4 font-bold">Category</th>
              <th className="p-4 font-bold">Price</th>
              <th className="p-4 font-bold">Stock</th>
              <th className="p-4 font-bold text-center">Available</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {menus.map((menu) => (
              <tr key={menu._id} className={`hover:bg-slate-50 transition-colors ${!menu.isAvailable ? 'opacity-60 bg-slate-50' : ''}`}>
                <td className="p-4 font-mono font-bold text-slate-500">
                  {menu.itemCode || '-'}
                </td>
                <td className="p-4">
                  <div className="font-bold text-slate-900">{menu.name}</div>
                  {menu.videoUrl && <span className="text-xs text-blue-600 font-semibold flex items-center gap-1 mt-1">▶ Has Video</span>}
                </td>
                <td className="p-4">
                  <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold uppercase tracking-wide">
                    {menu.category}
                  </span>
                </td>
                <td className="p-4 font-bold text-slate-900">₹{menu.price}</td>
                <td className="p-4">
                  {menu.trackInventory ? (
                    <span className={`font-bold ${menu.currentStock > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {menu.currentStock} left
                    </span>
                  ) : (
                    <span className="text-slate-400 font-medium text-sm">Not Tracked</span>
                  )}
                </td>
                <td className="p-4 text-center">
                  <button 
                    onClick={() => toggleAvailability(menu._id, menu.isAvailable)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${menu.isAvailable ? 'bg-emerald-500' : 'bg-slate-300'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${menu.isAvailable ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </td>
                <td className="p-4 text-right space-x-2">
                  <button onClick={() => handleEdit(menu)} className="text-blue-600 hover:text-blue-800 font-bold px-3 py-1 bg-blue-50 rounded-lg transition-colors">Edit</button>
                  <button onClick={() => handleDelete(menu._id)} className="text-rose-600 hover:text-rose-800 font-bold px-3 py-1 bg-rose-50 rounded-lg transition-colors">Delete</button>
                </td>
              </tr>
            ))}
            {menus.length === 0 && (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-500 font-medium">No menu items found. Add some to get started!</td>
              </tr>
            )}
          </tbody>
        </table>
        
        {pagination.totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-slate-200 bg-slate-50">
            <span className="text-sm font-bold text-slate-500">
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} items)
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => fetchMenus(pagination.page - 1)} 
                disabled={pagination.page === 1}
                className="px-4 py-2 border border-slate-200 bg-white rounded-lg font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button 
                onClick={() => fetchMenus(pagination.page + 1)} 
                disabled={pagination.page === pagination.totalPages}
                className="px-4 py-2 border border-slate-200 bg-white rounded-lg font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl w-full max-w-md shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-black text-slate-900 mb-6 tracking-tight">{editId ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Item Code / Number Shortcut</label>
                <input type="text" value={newMenu.itemCode || ''} onChange={e => setNewMenu({...newMenu, itemCode: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" placeholder="e.g. 72" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Name</label>
                <input type="text" value={newMenu.name} onChange={e => setNewMenu({...newMenu, name: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Category</label>
                <select 
                  value={newMenu.category} 
                  onChange={e => setNewMenu({...newMenu, category: e.target.value})} 
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50 appearance-none" 
                  required
                >
                  <option value="" disabled>Select a category...</option>
                  <option value="Starters">Starters</option>
                  <option value="Main Course">Main Course</option>
                  <option value="Breads">Breads</option>
                  <option value="Rice & Biryani">Rice & Biryani</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Desserts">Desserts</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Price (₹)</label>
                <input type="number" value={newMenu.price} onChange={e => setNewMenu({...newMenu, price: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" required />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Video URL (Optional for Digital Menu)</label>
                <input type="text" value={newMenu.videoUrl || ''} onChange={e => setNewMenu({...newMenu, videoUrl: e.target.value})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" placeholder="https://..." />
                {newMenu.videoUrl && (
                  <video src={newMenu.videoUrl} className="mt-2 h-24 w-full object-cover rounded-lg border border-slate-200" autoPlay loop muted playsInline />
                )}
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <input 
                  type="checkbox" 
                  id="trackInventory"
                  checked={newMenu.trackInventory} 
                  onChange={e => setNewMenu({...newMenu, trackInventory: e.target.checked})}
                  className="w-5 h-5 text-slate-900 border-slate-300 rounded focus:ring-slate-900"
                />
                <label htmlFor="trackInventory" className="text-sm font-bold text-slate-700 cursor-pointer">Track Inventory</label>
              </div>
              {newMenu.trackInventory && (
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Current Stock</label>
                  <input type="number" value={newMenu.currentStock} onChange={e => setNewMenu({...newMenu, currentStock: Number(e.target.value)})} className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" min="0" required />
                </div>
              )}
              <div className="flex gap-3 mt-8">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-slate-100 text-slate-700 p-3 rounded-xl font-bold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 bg-slate-900 text-white p-3 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md">{editId ? 'Update' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
