import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import { socket } from '../api/socket';
import Layout from '../components/Layout';

export default function KOT() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axiosInstance.get('/order/active');
        setOrders(res.data);
      } catch (error) {
        console.error(error);
      }
    };
    
    fetchOrders();

    socket.on('new_order', (order) => {
      setOrders(prev => {
        const exists = prev.find(o => o._id === order._id);
        if (exists) {
          return prev.map(o => o._id === order._id ? order : o);
        }
        return [...prev, order];
      });
      // Play a notification sound
      const audio = new Audio('/notification.mp3');
      audio.play().catch(e => console.log('Audio play failed:', e));
    });

    socket.on('order_status_update', (order) => {
      if (order.status === 'completed') {
        setOrders(prev => prev.filter(o => o._id !== order._id));
      } else {
        setOrders(prev => prev.map(o => o._id === order._id ? order : o));
      }
    });

    return () => {
      socket.off('new_order');
      socket.off('order_status_update');
    };
  }, []);

  const updateItemStatus = async (orderId, itemId, newStatus) => {
    try {
      await axiosInstance.put(`/order/${orderId}/item/${itemId}/status`, { status: newStatus });
    } catch (error) {
      alert('Error updating status');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'baking': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'ready': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'served': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <Layout>
      <div className="mb-8 border-b border-gray-200 pb-6">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Kitchen Display (KOT)</h1>
        <p className="text-gray-500 mt-2 font-medium">Manage live orders and preparation status</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {orders.map(order => (
          <div key={order._id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
            <div className={`h-2 w-full ${order.isParcel ? 'bg-purple-500' : 'bg-blue-500'}`}></div>
            <div className="p-5">
              <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {order.isParcel ? 'Parcel Order' : 'Dine-In'}
                  </span>
                  <h3 className="text-2xl font-black text-slate-900">
                    {order.isParcel ? 'Takeaway' : `Table ${order.tableId?.tableNumber || '?'}`}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Time</span>
                  <span className="font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg">
                    {new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {order.items.map(item => (
                  <div key={item._id} className={`p-4 rounded-xl border ${getStatusColor(item.status)} transition-colors`}>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex flex-col">
                        <span className="font-bold text-lg leading-tight">{item.quantity} x {item.name}</span>
                        {item.notes && (
                          <span className="text-sm font-bold text-red-600 mt-1.5 bg-red-50 px-2 py-1 rounded border border-red-200 shadow-sm inline-block w-fit">
                            📝 {item.notes}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button 
                        onClick={() => updateItemStatus(order._id, item._id, 'pending')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${item.status === 'pending' ? 'bg-amber-500 text-white shadow-sm' : 'bg-white/50 text-slate-600 hover:bg-white/80'}`}
                      >
                        Pending
                      </button>
                      <button 
                        onClick={() => updateItemStatus(order._id, item._id, 'baking')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${item.status === 'baking' ? 'bg-blue-500 text-white shadow-sm' : 'bg-white/50 text-slate-600 hover:bg-white/80'}`}
                      >
                        Baking
                      </button>
                      <button 
                        onClick={() => updateItemStatus(order._id, item._id, 'ready')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${item.status === 'ready' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-white/50 text-slate-600 hover:bg-white/80'}`}
                      >
                        Ready
                      </button>
                      <button 
                        onClick={() => updateItemStatus(order._id, item._id, 'served')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${item.status === 'served' ? 'bg-slate-600 text-white shadow-sm' : 'bg-white/50 text-slate-600 hover:bg-white/80'}`}
                      >
                        Served
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="col-span-full py-16 text-center text-slate-400">
            <span className="text-5xl block mb-4 opacity-30">🧑‍🍳</span>
            <p className="text-xl font-medium text-slate-500">No active orders</p>
            <p className="text-sm mt-1">Kitchen is all caught up!</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
