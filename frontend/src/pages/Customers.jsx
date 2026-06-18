import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, totalItems: 0 });
  const [search, setSearch] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  const fetchCustomers = async (page = pagination.page) => {
    try {
      const res = await axiosInstance.get(`/customers?page=${page}&limit=${pagination.limit}&search=${search}`);
      setCustomers(res.data.customers);
      setPagination(prev => ({ ...prev, page: res.data.currentPage, totalPages: res.data.totalPages, totalItems: res.data.totalItems }));
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchCustomers(1);
  }, [search]);

  const handlePayDue = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.put(`/customers/${selectedCustomer._id}/pay-due`, { amountPaid: Number(payAmount) });
      setShowPayModal(false);
      setPayAmount('');
      setSelectedCustomer(null);
      fetchCustomers();
      alert('Due payment recorded successfully!');
    } catch (error) {
      alert('Error recording payment');
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Customer Directory</h1>
          <p className="text-gray-500 mt-2 font-medium">Manage customer accounts and dues</p>
        </div>
        <div className="w-72">
          <input 
            type="text" 
            placeholder="Search by name or phone..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-white shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm tracking-wider uppercase">
              <th className="p-4 font-bold">Customer Info</th>
              <th className="p-4 font-bold text-right">Total Spent</th>
              <th className="p-4 font-bold text-right">Due Amount</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((customer) => (
              <tr key={customer._id} className="hover:bg-slate-50 transition-colors">
                <td className="p-4">
                  <div className="font-bold text-slate-900">{customer.name}</div>
                  <div className="text-sm font-medium text-slate-500 mt-1">{customer.phone}</div>
                </td>
                <td className="p-4 font-bold text-slate-900 text-right">₹{customer.totalSpent.toFixed(2)}</td>
                <td className="p-4 text-right">
                  {customer.dueAmount > 0 ? (
                    <span className="font-bold text-red-600 bg-red-50 px-3 py-1 rounded-full">₹{customer.dueAmount.toFixed(2)}</span>
                  ) : (
                    <span className="font-bold text-slate-400">₹0.00</span>
                  )}
                </td>
                <td className="p-4 text-right">
                  {customer.dueAmount > 0 && (
                    <button 
                      onClick={() => { setSelectedCustomer(customer); setShowPayModal(true); }}
                      className="text-emerald-600 hover:text-emerald-800 font-bold px-4 py-2 bg-emerald-50 rounded-lg transition-colors"
                    >
                      Pay Due
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan="4" className="p-8 text-center text-slate-500 font-medium">No customers found.</td>
              </tr>
            )}
          </tbody>
        </table>

        {pagination.totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-slate-200 bg-slate-50">
            <span className="text-sm font-bold text-slate-500">
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} customers)
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => fetchCustomers(pagination.page - 1)} 
                disabled={pagination.page === 1}
                className="px-4 py-2 border border-slate-200 bg-white rounded-lg font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button 
                onClick={() => fetchCustomers(pagination.page + 1)} 
                disabled={pagination.page === pagination.totalPages}
                className="px-4 py-2 border border-slate-200 bg-white rounded-lg font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {showPayModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl w-full max-w-sm shadow-2xl border border-slate-100">
            <h2 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Pay Dues</h2>
            <p className="text-sm font-medium text-slate-500 mb-6">For {selectedCustomer?.name}</p>
            
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 mb-6 flex justify-between items-center">
              <span className="font-bold text-red-800">Total Due</span>
              <span className="text-xl font-black text-red-900">₹{selectedCustomer?.dueAmount.toFixed(2)}</span>
            </div>

            <form onSubmit={handlePayDue} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Amount Paying</label>
                <input 
                  type="number" 
                  value={payAmount} 
                  onChange={e => setPayAmount(e.target.value)} 
                  className="w-full p-4 text-xl font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none bg-slate-50" 
                  max={selectedCustomer?.dueAmount}
                  required 
                />
              </div>
              <div className="flex gap-3 mt-8">
                <button type="button" onClick={() => setShowPayModal(false)} className="flex-1 bg-slate-100 text-slate-700 p-3 rounded-xl font-bold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 bg-slate-900 text-white p-3 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md">Confirm Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
