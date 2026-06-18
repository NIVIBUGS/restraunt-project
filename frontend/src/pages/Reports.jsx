import React, { useState, useEffect, Fragment } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function Reports() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, totalPages: 1, totalItems: 0 });
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const fetchHistory = async (page = pagination.page) => {
    try {
      const res = await axiosInstance.get(`/order/history?page=${page}&limit=${pagination.limit}`);
      setOrders(res.data.orders);
      setPagination(prev => ({ ...prev, page: res.data.currentPage, totalPages: res.data.totalPages, totalItems: res.data.totalOrders }));
    } catch (error) {
      console.error('Error fetching order history', error);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const toggleExpand = (orderId) => {
    setExpandedOrderId(prev => prev === orderId ? null : orderId);
  };

  return (
    <Layout>
      <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Order History & Reports</h1>
          <p className="text-gray-500 mt-2 font-medium">View completed orders and historical data</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm tracking-wider uppercase">
                <th className="p-4 font-bold w-10"></th>
                <th className="p-4 font-bold">Order ID</th>
                <th className="p-4 font-bold">Date & Time</th>
                <th className="p-4 font-bold">Customer / Table</th>
                <th className="p-4 font-bold">Payment Method</th>
                <th className="p-4 font-bold text-right">Grand Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <React.Fragment key={order._id}>
                  <tr onClick={() => toggleExpand(order._id)} className="hover:bg-slate-50 transition-colors cursor-pointer group">
                    <td className="p-4 text-center text-slate-400 group-hover:text-slate-600">
                      {expandedOrderId === order._id ? '▼' : '▶'}
                    </td>
                    <td className="p-4 font-mono font-bold text-slate-500">#{order._id.slice(-6).toUpperCase()}</td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{new Date(order.createdAt).toLocaleDateString()}</div>
                      <div className="text-xs text-slate-500 font-medium">
                        {new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(order.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                    </td>
                    <td className="p-4">
                      {order.isParcel ? (
                        <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Takeaway</span>
                      ) : (
                        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Table {order.tableId?.tableNumber || '-'}</span>
                      )}
                      {order.customerId && (
                        <div className="text-sm font-medium text-slate-700 mt-1">Customer: {order.customerId.name}</div>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-slate-700 uppercase">{order.paymentMethod || 'CASH'}</span>
                      {order.paymentStatus !== 'paid' && (
                        <span className={`ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${order.paymentStatus === 'due' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                          {order.paymentStatus}
                        </span>
                      )}
                    </td>
                    <td className="p-4 font-black text-slate-900 text-right text-lg">₹{order.grandTotal || order.totalAmount}</td>
                  </tr>
                  
                  {expandedOrderId === order._id && (
                    <tr className="bg-[#f8f9fa] border-b border-slate-200">
                      <td colSpan="6" className="p-0">
                        <div className="p-6">
                          <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Order Timeline & KOT Details</h3>
                          
                          <div className="flex flex-col gap-4 max-w-2xl">
                            {Object.entries(
                              order.items.reduce((acc, item) => {
                                const kot = item.kotNumber || 1;
                                if (!acc[kot]) acc[kot] = { items: [], addedAt: item.addedAt || order.createdAt };
                                acc[kot].items.push(item);
                                return acc;
                              }, {})
                            ).map(([kotNumber, kotData]) => (
                              <div key={`kot-${kotNumber}`} className="bg-white border border-slate-200 rounded overflow-hidden shadow-sm">
                                <div className="bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2 border-b border-slate-300 flex justify-between">
                                  <span>KOT - {kotNumber}</span>
                                  <span>Time - {new Date(kotData.addedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                </div>
                                <div className="divide-y divide-slate-100">
                                  {kotData.items.map((item, idx) => (
                                    <div key={idx} className="flex px-4 py-2 text-sm">
                                      <div className="flex-1 font-bold text-slate-700">
                                         {item.name}
                                         {item.notes && <span className="block text-[10px] text-slate-500 italic mt-0.5">Note: {item.notes}</span>}
                                      </div>
                                      <div className="w-16 text-center font-black text-slate-700">{item.quantity}</div>
                                      <div className="w-24 text-right font-black text-slate-900">₹{item.price * item.quantity}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500 font-medium">No completed orders yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-slate-200 bg-slate-50">
            <span className="text-sm font-bold text-slate-500">
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} orders)
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => fetchHistory(pagination.page - 1)} 
                disabled={pagination.page === 1}
                className="px-4 py-2 border border-slate-200 bg-white rounded-lg font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button 
                onClick={() => fetchHistory(pagination.page + 1)} 
                disabled={pagination.page === pagination.totalPages}
                className="px-4 py-2 border border-slate-200 bg-white rounded-lg font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
