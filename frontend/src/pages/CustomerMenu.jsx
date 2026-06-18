import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import { socket } from '../api/socket';
import { useSearchParams } from 'react-router-dom';

export default function CustomerMenu() {
  const [menus, setMenus] = useState([]);
  const [cart, setCart] = useState([]);
  const [existingOrder, setExistingOrder] = useState(null);
  const [searchParams] = useSearchParams();
  const tableId = searchParams.get('table');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const menuRes = await axiosInstance.get('/menu');
        const menusData = menuRes.data.menus || menuRes.data;
        setMenus(menusData.filter(m => m.isAvailable));

        if (tableId) {
          const ordersRes = await axiosInstance.get('/order/active');
          const tableOrder = ordersRes.data.find(o => (o.tableId?._id || o.tableId) === tableId);
          if (tableOrder) setExistingOrder(tableOrder);
        }
      } catch (error) {
        console.error(error);
      }
    };
    fetchData();

    socket.on('new_order', (order) => {
      if (tableId && (order.tableId?._id || order.tableId) === tableId) {
        setExistingOrder(order);
      }
    });

    socket.on('order_status_update', (order) => {
      if (tableId && (order.tableId?._id || order.tableId) === tableId) {
        if (order.status === 'completed') setExistingOrder(null);
        else setExistingOrder(order);
      }
    });

    return () => {
      socket.off('new_order');
      socket.off('order_status_update');
    };
  }, [tableId]);

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === item._id);
      if (existing) {
        return prev.map(i => i._id === item._id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1, notes: '' }];
    });
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(i => {
      if (i._id === id) {
        const newQ = i.quantity + delta;
        return newQ > 0 ? { ...i, quantity: newQ } : i;
      }
      return i;
    }).filter(i => i.quantity > 0));
  };

  const updateNotes = (id, notes) => {
    setCart(prev => prev.map(i => i._id === id ? { ...i, notes } : i));
  };

  const placeOrder = async () => {
    if (!tableId) return alert('Please scan a valid table QR code');
    try {
      const orderItems = cart.map(item => ({
        menuItem: item._id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        notes: item.notes
      }));
      await axiosInstance.post('/order', { tableId, items: orderItems, isParcel: false });
      alert('Order placed successfully! Chef is preparing your food.');
      setCart([]);
    } catch (error) {
      alert('Error placing order');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Decorative gradient orb */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-indigo-600/30 to-purple-800/30 blur-[120px] pointer-events-none"></div>

      <div className="max-w-4xl mx-auto p-6 relative z-10">
        <header className="mb-12 text-center mt-8">
          <h1 className="text-5xl font-black tracking-tight mb-3 bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-purple-400">Our Digital Menu</h1>
          <p className="text-slate-400 font-medium">Experience dining like never before</p>
        </header>

        {existingOrder && existingOrder.items.length > 0 && (
          <div className="mb-12 bg-slate-900/50 backdrop-blur-xl border border-slate-700 rounded-3xl p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">🍽️</span> Already Ordered
            </h2>
            <div className="space-y-3">
              {existingOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-black/40 p-4 rounded-xl border border-white/5">
                  <div>
                    <div className="font-bold text-slate-200 flex items-center gap-2">
                      {item.name}
                      {item.notes && <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full uppercase tracking-wider border border-amber-500/20">Note: {item.notes}</span>}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">₹{item.price} x {item.quantity}</div>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="font-black text-indigo-300">₹{item.price * item.quantity}</div>
                    <div className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded mt-1 ${item.status === 'served' ? 'bg-slate-500/20 text-slate-300' : item.status === 'ready' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>{item.status}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-sm">Total Bill So Far</span>
              <span className="text-2xl font-black text-white">₹{existingOrder.totalAmount}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-32">
          {menus.map(item => (
            <div key={item._id} className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl overflow-hidden hover:border-slate-700 transition-all duration-500 group animate-heavy-float relative">
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10 pointer-events-none"></div>
              {item.videoUrl ? (
                <div className="h-64 w-full relative overflow-hidden bg-slate-800">
                  <video 
                    src={item.videoUrl} 
                    className="w-full h-full object-cover animate-tagda-kb" 
                    autoPlay loop muted playsInline 
                  />
                </div>
              ) : (
                <div className="h-64 w-full bg-slate-800 flex items-center justify-center">
                  <span className="text-4xl">🍽️</span>
                </div>
              )}
              
              <div className="p-6 relative z-20 -mt-10">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-2xl font-black text-white drop-shadow-md">{item.name}</h3>
                  <span className="text-xl font-bold text-indigo-400 drop-shadow-md">₹{item.price}</span>
                </div>
                <span className="inline-block px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-slate-300 uppercase tracking-wider mb-4 border border-white/5">
                  {item.category}
                </span>
                <button 
                  onClick={() => addToCart(item)}
                  className="w-full bg-white text-black py-3 rounded-xl font-bold hover:bg-indigo-50 transition-all active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_25px_rgba(255,255,255,0.2)]"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>

        {cart.length > 0 && (
          <div className="fixed bottom-0 left-0 w-full z-50 animate-[slideUp_0.3s_ease-out]">
            <div className="max-w-4xl mx-auto bg-slate-900/95 backdrop-blur-xl border-t border-slate-700 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] rounded-t-3xl overflow-hidden flex flex-col max-h-[80vh]">
              <div className="w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
              
              <div className="p-4 bg-slate-800/50 border-b border-slate-700 flex justify-between items-center">
                <h3 className="font-bold text-white text-lg">Your Cart</h3>
                <span className="text-slate-400 text-sm">{cart.length} Items</span>
              </div>

              <div className="overflow-y-auto p-4 space-y-3">
                {cart.map((item, idx) => (
                  <div key={idx} className="bg-black/40 p-4 rounded-2xl border border-white/5 flex flex-col gap-3">
                    <div className="flex justify-between items-center">
                      <div className="font-bold text-white">{item.name}</div>
                      <div className="font-black text-indigo-300">₹{item.price * item.quantity}</div>
                    </div>
                    <div className="flex gap-4 items-center">
                      <div className="flex items-center bg-slate-800 rounded-lg border border-slate-700">
                        <button onClick={() => updateQuantity(item._id, -1)} className="px-3 py-1 text-slate-300 hover:text-white font-bold">-</button>
                        <span className="px-2 text-sm font-bold text-white w-6 text-center">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item._id, 1)} className="px-3 py-1 text-slate-300 hover:text-white font-bold">+</button>
                      </div>
                      <input 
                        type="text" 
                        placeholder="Add cooking instructions (optional)..." 
                        value={item.notes || ''}
                        onChange={(e) => updateNotes(item._id, e.target.value)}
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 bg-slate-900 border-t border-slate-700 flex justify-between items-center">
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider text-xs mb-1">Total Amount</p>
                  <p className="font-black text-3xl text-white">₹{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}</p>
                </div>
                <button 
                  onClick={placeOrder}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-2xl font-black tracking-wide hover:from-indigo-500 hover:to-purple-500 transition-all shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] active:scale-95"
                >
                  PLACE ORDER
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
