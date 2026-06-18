import { useState, useEffect, useRef, useMemo } from 'react';
import axiosInstance from '../api/axiosInstance';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';

export default function StaffTableOrder() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const [menus, setMenus] = useState([]);
  const [table, setTable] = useState(null);
  const [cart, setCart] = useState([]);
  const [existingOrder, setExistingOrder] = useState(null);
  const [listening, setListening] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [rightTab, setRightTab] = useState('current');
  const [tableHistory, setTableHistory] = useState([]);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [customerDetails, setCustomerDetails] = useState({
    mobile: '', name: '', address: '', locality: '', extraInfo: ''
  });
  
  const itemsContainerRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [menuRes, tableRes, ordersRes, historyRes] = await Promise.all([
          axiosInstance.get('/menu'),
          axiosInstance.get('/table'),
          axiosInstance.get('/order/active'),
          axiosInstance.get(`/order/history?limit=5`) // Fetch history just in case
        ]);
        
        const menusData = menuRes.data.menus || menuRes.data;
        setMenus(menusData.filter(m => m.isAvailable));
        
        const currentTable = tableRes.data.find(t => t._id === tableId);
        setTable(currentTable);

        const tableOrder = ordersRes.data.find(o => o.tableId?._id === tableId || o.tableId === tableId);
        if (tableOrder) {
          setExistingOrder(tableOrder);
        }

        // Filter history for this table
        if (historyRes.data && historyRes.data.orders) {
          const pastOrders = historyRes.data.orders.filter(o => o.tableId?._id === tableId || o.tableId === tableId);
          setTableHistory(pastOrders);
        }
      } catch (error) {
        console.error(error);
      }
    };
    fetchData();
  }, [tableId]);

  const categories = useMemo(() => {
    const cats = new Set(menus.map(m => m.category || 'Uncategorized'));
    return ['All', ...Array.from(cats)];
  }, [menus]);

  const filteredMenus = useMemo(() => {
    return menus.filter(item => {
      const query = searchQuery.toLowerCase();
      const matchesName = item.name.toLowerCase().includes(query);
      const matchesCode = item.itemCode && item.itemCode.toString() === query;
      const initials = item.name.split(' ').map(n => n[0]).join('').toLowerCase();
      const matchesInitials = initials.includes(query);
      
      const matchesSearch = matchesName || matchesCode || matchesInitials;
      const matchesCategory = selectedCategory === 'All' || (item.category || 'Uncategorized') === selectedCategory;
      
      return matchesSearch && matchesCategory;
    });
  }, [menus, searchQuery, selectedCategory]);

  useEffect(() => {
    setSelectedIndex(-1);
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (filteredMenus.length === 0) return;

      const isInputFocused = document.activeElement.tagName === 'INPUT';

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (isInputFocused) {
          document.activeElement.blur();
          setSelectedIndex(0);
          scrollToItem(0);
        } else {
          setSelectedIndex(prev => {
            const nextIndex = prev < filteredMenus.length - 1 ? prev + 1 : prev;
            scrollToItem(nextIndex);
            return nextIndex;
          });
        }
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedIndex(prev => {
          if (prev <= 0) {
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
              setTimeout(() => searchInput.focus(), 0);
            }
            return -1;
          }
          const nextIndex = prev - 1;
          scrollToItem(nextIndex);
          return nextIndex;
        });
      } else if (e.key === 'Enter') {
        if (selectedIndex >= 0 && selectedIndex < filteredMenus.length) {
          e.preventDefault();
          addToCart(filteredMenus[selectedIndex]);
        }
      } else if (e.key.length === 1 || e.key === 'Backspace') {
        if (!isInputFocused) {
          const searchInput = document.getElementById('search-input');
          if (searchInput) searchInput.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredMenus, selectedIndex]);

  const scrollToItem = (index) => {
    if (!itemsContainerRef.current) return;
    const itemElements = itemsContainerRef.current.children;
    if (itemElements[index]) {
      itemElements[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const startVoiceOrdering = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Voice ordering is not supported in this browser.");
      return;
    }
    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      processVoiceCommand(transcript);
    };
    recognition.start();
  };

  const processVoiceCommand = (transcript) => {
    const words = transcript.split(' ');
    let matchedItem = null;
    let quantity = 1;
    for (let word of words) {
      const num = parseInt(word);
      if (!isNaN(num)) quantity = num;
    }
    for (let item of menus) {
      if (transcript.includes(item.name.toLowerCase())) {
        matchedItem = item;
        break;
      }
    }
    if (matchedItem) {
      for (let i = 0; i < quantity; i++) {
        addToCart(matchedItem);
      }
      alert(`Added ${quantity} ${matchedItem.name} to cart.`);
    } else {
      alert(`Could not understand item from: "${transcript}"`);
    }
  };

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === item._id);
      if (existing) {
        return prev.map(i => i._id === item._id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1, notes: '' }];
    });
  };

  const updateNotes = (id, notes) => {
    setCart(prev => prev.map(i => i._id === id ? { ...i, notes } : i));
  };

  const handleDeleteExistingItem = async (itemId) => {
    if (!existingOrder) return;
    if (!window.confirm('Remove this item from the active order?')) return;
    try {
      await axiosInstance.delete(`/order/${existingOrder._id}/item/${itemId}`);
      alert('Item removed successfully');
      setExistingOrder(prev => ({
        ...prev,
        items: prev.items.filter(i => i._id !== itemId)
      }));
    } catch (error) {
      alert('Error removing item');
    }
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

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(i => i._id !== id));
  };

  const placeOrder = async (e, actionType = 'save') => {
    if (e) e.stopPropagation();
    if (cart.length === 0 && !existingOrder) return;
    
    try {
      const orderItems = cart.map(item => ({
        menuItem: item._id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        notes: item.notes
      }));
      
      const payload = { 
        tableId: tableId,
        isParcel: false, 
        items: orderItems 
      };

      if (customerDetails.mobile) {
        payload.customerDetails = {
          phone: customerDetails.mobile,
          name: customerDetails.name,
          address: customerDetails.address,
          locality: customerDetails.locality
        };
      }
      
      if (actionType === 'ebill') {
        if (!customerDetails.mobile) {
          alert('Please enter a mobile number in the Customer form to send eBill.');
          setShowCustomerForm(true);
          return;
        }
        payload.isEbill = true;
      }
      
      const response = await axiosInstance.post('/order', payload);
      
      if (actionType === 'ebill') {
        alert(`eBill requested. It will be sent as a PDF via WhatsApp to ${customerDetails.mobile}`);
        navigate('/tables');
      } else {
        alert('Order saved successfully!');
        navigate('/tables');
      }
    } catch (error) {
      alert('Error saving order');
    }
  };

  if (!table) return <Layout><div className="p-8 text-center font-bold text-slate-500">Loading table...</div></Layout>;

  return (
    <Layout>
      <div className="flex h-[calc(100vh-60px)] -m-8 bg-slate-200 font-sans">
        
        {/* Left Category Sidebar */}
        <div className="w-48 bg-[#5f6368] flex flex-col h-full overflow-y-auto shrink-0 custom-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`text-left px-4 py-4 text-[13px] font-bold border-b border-[#73777d] transition-colors leading-tight ${
                selectedCategory === cat 
                  ? 'bg-[#00c853] text-white' 
                  : 'text-gray-200 hover:bg-[#73777d]'
              }`}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Middle Items Grid */}
        <div className="flex-1 flex flex-col h-full bg-[#f1f3f4] overflow-hidden">
          {/* Top Search Bar */}
          <div className="flex bg-white h-14 shrink-0 shadow-sm z-10">
            <div className="flex items-center px-4 border-r border-slate-200 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors text-sm font-bold text-gray-600" onClick={() => navigate('/tables')}>
              ← Tables
            </div>
            <div className="flex-1 relative flex items-center border-r border-slate-200">
              <span className="absolute left-4 text-slate-400">🔍</span>
              <input 
                id="search-input"
                type="text" 
                placeholder="Search item"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-full pl-12 pr-4 outline-none text-sm font-medium text-slate-800"
              />
            </div>
            <div className="w-40 relative flex items-center bg-gray-50 border-r border-slate-200">
               <input type="text" placeholder="Short Code" className="w-full h-full px-4 outline-none text-sm bg-transparent" />
            </div>
            <div className="w-32 flex items-center justify-center bg-white cursor-pointer hover:bg-gray-50" onClick={startVoiceOrdering} title="Voice Order">
               <span className={`text-xl ${listening ? 'animate-pulse text-red-600' : 'text-slate-400'}`}>🎤</span>
            </div>
          </div>

          {/* Items Grid */}
          <div ref={itemsContainerRef} className="flex-1 overflow-y-auto p-3 custom-scrollbar">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 content-start">
              {filteredMenus.map((item, index) => {
                const borderColors = ['border-[#4caf50]', 'border-[#f44336]', 'border-[#ff9800]', 'border-[#2196f3]'];
                const borderColor = borderColors[item.name.length % borderColors.length];
                
                return (
                  <button
                    key={item._id}
                    onClick={() => addToCart(item)}
                    className={`bg-white border-l-4 ${borderColor} rounded flex flex-col items-center justify-center p-2 h-24 shadow-sm transition-all active:scale-95 text-center relative overflow-hidden group ${index === selectedIndex ? 'ring-2 ring-blue-500 scale-[1.02] bg-blue-50' : 'hover:shadow'}`}
                  >
                    {item.itemCode && <span className="absolute top-1 left-1 text-[10px] text-gray-400 font-bold">{item.itemCode}</span>}
                    <span className="text-[12px] font-bold text-gray-800 leading-tight line-clamp-3 group-hover:text-blue-600">{item.name}</span>
                  </button>
                )
              })}
            </div>
            {filteredMenus.length === 0 && (
              <div className="p-12 text-center text-slate-500 font-medium">No menu items found.</div>
            )}
          </div>
        </div>

        {/* Right Cart Sidebar */}
        <div className="w-[420px] xl:w-[480px] bg-white flex flex-col h-full shrink-0 shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.1)] z-20">
          {/* Order Type Tabs */}
          <div className="flex h-12 bg-[#424242] text-white shrink-0">
             <button onClick={() => setRightTab('current')} className={`flex-1 text-[13px] font-bold ${rightTab === 'current' ? 'bg-[#d32f2f]' : 'bg-[#424242] hover:bg-gray-700 transition-colors'}`}>Table Dine In</button>
             <button onClick={() => setRightTab('history')} className={`flex-1 text-[13px] font-bold border-l border-gray-600 ${rightTab === 'history' ? 'bg-[#d32f2f]' : 'bg-[#424242] hover:bg-gray-700 transition-colors'}`}>Table History</button>
          </div>

          {rightTab === 'current' ? (
            <>
              {/* Table Info Bar */}
              <div className="flex flex-col border-b border-gray-200 bg-white shrink-0 shadow-sm z-10">
                <div className="flex items-center justify-between px-4 py-2 h-14">
                   <div className="flex items-center gap-6 text-gray-500 text-lg relative">
                     <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Table Info">🪑</span>
                     <span 
                       className={`cursor-pointer transition-colors ${showCustomerForm ? 'text-blue-600' : 'hover:text-gray-800'}`} 
                       title="Customer Info"
                       onClick={() => setShowCustomerForm(!showCustomerForm)}
                     >👤</span>
                     <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Guests">👥</span>
                     <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Notes">📝</span>
                   </div>
                   <div className="bg-[#fff59d] border border-yellow-400 text-yellow-900 text-[11px] font-black px-3 py-1.5 rounded uppercase tracking-wider shadow-sm">
                      Table {table.tableNumber}
                   </div>
                </div>

                {/* Customer Details Form */}
                {showCustomerForm && (
                  <div className="bg-slate-50 border-t border-slate-200 p-3 flex flex-col gap-2 text-[11px]">
                     <div className="flex items-center gap-2">
                        <label className="w-16 text-right font-bold text-slate-600">Mobile:</label>
                        <input type="text" value={customerDetails.mobile} onChange={e => setCustomerDetails({...customerDetails, mobile: e.target.value})} className="flex-1 border border-slate-300 rounded px-2 py-1 outline-none focus:border-blue-500" placeholder="Enter mobile number" />
                     </div>
                     <div className="flex items-center gap-2">
                        <label className="w-16 text-right font-bold text-slate-600">Name:</label>
                        <input type="text" value={customerDetails.name} onChange={e => setCustomerDetails({...customerDetails, name: e.target.value})} className="flex-1 border border-slate-300 rounded px-2 py-1 outline-none focus:border-blue-500" />
                     </div>
                     <div className="flex items-center gap-2">
                        <label className="w-16 text-right font-bold text-slate-600">Add:</label>
                        <input type="text" value={customerDetails.address} onChange={e => setCustomerDetails({...customerDetails, address: e.target.value})} className="flex-1 border border-slate-300 rounded px-2 py-1 outline-none focus:border-blue-500" />
                     </div>
                     <div className="flex items-center gap-2">
                        <label className="w-16 text-right font-bold text-slate-600">Locality:</label>
                        <input type="text" value={customerDetails.locality} onChange={e => setCustomerDetails({...customerDetails, locality: e.target.value})} className="flex-1 border border-slate-300 rounded px-2 py-1 outline-none focus:border-blue-500" />
                     </div>
                     <div className="flex items-center gap-2">
                        <label className="w-16 text-right font-bold text-slate-600">Extra Info:</label>
                        <input type="text" value={customerDetails.extraInfo} onChange={e => setCustomerDetails({...customerDetails, extraInfo: e.target.value})} className="flex-1 border border-slate-300 rounded px-2 py-1 outline-none focus:border-blue-500" />
                     </div>
                  </div>
                )}
              </div>

              {/* Cart Items Header */}
              <div className="flex px-4 py-2.5 bg-gray-100 text-[10px] font-black text-gray-500 border-b border-gray-200 uppercase tracking-wider shrink-0">
                <div className="flex-1">Items</div>
                <div className="w-24 text-center">Check Items</div>
                <div className="w-16 text-center">Qty.</div>
                <div className="w-20 text-right">Price</div>
              </div>

              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto bg-white custom-scrollbar flex flex-col">
                
                {/* Existing Order Items */}
                {existingOrder && existingOrder.items.length > 0 && (
                  <div className="border-b border-gray-200 pb-2 mb-2 bg-gray-50/50">
                    <div className="bg-yellow-100/50 text-yellow-800 text-[10px] font-bold uppercase tracking-wider px-4 py-1.5 border-b border-yellow-200">Already Ordered (Running KOT)</div>
                    <div className="flex flex-col">
                      {Object.entries(
                        existingOrder.items.reduce((acc, item) => {
                          const kot = item.kotNumber || 1;
                          if (!acc[kot]) acc[kot] = { items: [], addedAt: item.addedAt || existingOrder.createdAt };
                          acc[kot].items.push(item);
                          return acc;
                        }, {})
                      ).map(([kotNumber, kotData]) => (
                        <div key={`kot-${kotNumber}`} className="border-b border-gray-200 last:border-0 pb-1">
                          <div className="bg-[#eaebed] text-slate-700 text-[11px] font-bold px-4 py-1.5 border-y border-slate-300 flex justify-between uppercase">
                            <span>KOT - {kotNumber}</span>
                            <span>Time - {new Date(kotData.addedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <div className="divide-y divide-gray-100">
                            {kotData.items.map((item, idx) => (
                              <div key={idx} className="flex px-4 py-2 opacity-80 group items-center">
                                <div className="flex-1 pr-2 flex items-center gap-2">
                                   <button onClick={() => handleDeleteExistingItem(item._id)} className="text-white bg-[#d32f2f] rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold leading-none opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                                   <div>
                                     <p className="text-[12px] font-bold text-gray-700 leading-snug">{item.name}</p>
                                     {item.notes && <p className="text-[10px] text-gray-500 italic">Note: {item.notes}</p>}
                                   </div>
                                </div>
                                <div className="w-24 flex items-center justify-center"></div>
                                <div className="w-16 flex items-center justify-center">
                                   <span className="text-xs font-black text-gray-700">{item.quantity}</span>
                                </div>
                                <div className="w-20 text-right text-[12px] font-black text-gray-700">
                                   {item.price * item.quantity}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Items */}
                <div className="bg-blue-50/50 text-blue-800 text-[10px] font-bold uppercase tracking-wider px-4 py-1.5 border-b border-blue-100">New Items</div>
                {cart.length === 0 ? (
                   <div className="flex-1 flex flex-col items-center justify-center text-gray-400 min-h-[150px]">
                     <p className="font-bold text-gray-500 text-sm">No new items added</p>
                     <p className="text-xs text-gray-400 mt-1">Select items from the left menu</p>
                   </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {cart.map((item, idx) => (
                      <div key={idx} className="flex flex-col px-4 py-3 hover:bg-blue-50/30 transition-colors group">
                        <div className="flex">
                          <div className="flex-1 pr-2 flex flex-col justify-center">
                             <p className="text-[13px] font-bold text-gray-800 leading-snug">{item.name}</p>
                          </div>
                          <div className="w-24 flex items-center justify-center">
                            <span className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">👁️</span>
                          </div>
                          <div className="w-24 flex items-center justify-center gap-1">
                             <button onClick={() => updateQuantity(item._id, -1)} className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded text-gray-600 font-bold border border-gray-200 transition-colors">-</button>
                             <span className="w-6 text-center text-sm font-black text-gray-900">{item.quantity}</span>
                             <button onClick={() => updateQuantity(item._id, 1)} className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded text-gray-600 font-bold border border-gray-200 transition-colors">+</button>
                          </div>
                          <div className="w-20 text-right text-[13px] font-black text-gray-900 flex items-center justify-end gap-2">
                             {item.price * item.quantity}
                             <button onClick={() => removeFromCart(item._id)} className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity" title="Remove Item">✖</button>
                          </div>
                        </div>
                        <div className="mt-2 pl-1 pr-20">
                           <input 
                             type="text" 
                             placeholder="Add cooking instructions..." 
                             value={item.notes || ''} 
                             onChange={(e) => updateNotes(item._id, e.target.value)}
                             className="w-full text-[11px] p-1.5 border border-gray-200 rounded bg-gray-50 outline-none focus:border-gray-400 text-gray-600"
                           />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Actions Area */}
              <div className="bg-[#424242] text-white flex flex-col shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.1)]">
                 <div className="flex items-center gap-2 px-3 py-2 border-b border-[#555]">
                    <button className="bg-[#d32f2f] hover:bg-red-700 px-3 py-1.5 rounded text-[11px] font-bold shadow-sm transition-colors">Bogo Offer</button>
                    <button className="bg-[#d32f2f] hover:bg-red-700 px-3 py-1.5 rounded text-[11px] font-bold shadow-sm transition-colors">Split</button>
                    <label className="flex items-center gap-2 ml-2 text-[11px] font-bold cursor-pointer hover:text-gray-200 transition-colors">
                      <input type="checkbox" className="w-3.5 h-3.5 accent-[#d32f2f] rounded-sm cursor-pointer" />
                      Complimentary
                    </label>
                    <div className="ml-auto text-yellow-400 font-bold text-xs px-2 flex flex-col items-end leading-tight">
                      <span className="text-[10px] text-gray-400">New Item Total</span>
                      <span className="text-xl">{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}</span>
                    </div>
                 </div>

                 <div className="grid grid-cols-[1fr_1fr_1fr_1.5fr] gap-1.5 px-3 py-3">
                    <div className="bg-[#d32f2f] text-white font-bold text-[11px] py-2.5 rounded shadow-sm uppercase tracking-wider col-span-4 flex cursor-pointer">
                      <div className="flex-1 border-r border-red-800/50 flex items-center justify-center hover:bg-red-700 transition-colors" onClick={(e) => placeOrder(e, 'save')}>Save</div>
                      <div className="flex-1 border-r border-red-800/50 flex items-center justify-center hover:bg-red-700 transition-colors" onClick={(e) => placeOrder(e, 'save')}>Save & Print</div>
                      <div className="flex-1 border-r border-red-800/50 flex items-center justify-center hover:bg-red-700 transition-colors" onClick={(e) => placeOrder(e, 'ebill')}>Save & eBill</div>
                      <div className="flex-[0.5] border-r border-red-800/50 bg-[#374151] hover:bg-gray-800 flex items-center justify-center transition-colors" onClick={(e) => { e.stopPropagation(); navigate('/billing', { state: { tableId } }); }}>Go to Billing</div>
                      <div className="flex-[1] bg-transparent text-gray-300 hover:text-white hover:bg-[#555] flex items-center justify-center transition-colors" onClick={(e) => placeOrder(e, 'save')}>Add to KOT</div>
                    </div>
                 </div>
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto bg-[#f8f9fa] custom-scrollbar flex flex-col p-4">
              <h2 className="text-xl font-black text-slate-800 mb-4 tracking-tight">Table {table.tableNumber} History</h2>
              
              {tableHistory.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                  <span className="text-4xl mb-2">📜</span>
                  <p className="font-bold">No past completed orders found.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {tableHistory.map((pastOrder) => (
                    <div key={pastOrder._id} className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
                      <div className="bg-[#e0e0e0] text-slate-700 px-4 py-2 border-b border-[#ccc] flex justify-between items-center text-[11px] font-bold">
                        <div>Table Started By Admin</div>
                        <div className="flex gap-4">
                           <span>Date and Time {new Date(pastOrder.createdAt).toLocaleDateString()} {new Date(pastOrder.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false})}</span>
                           <span className="text-[#d32f2f]">Checkout: {new Date(pastOrder.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false})}</span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col">
                        {Object.entries(
                          pastOrder.items.reduce((acc, item) => {
                            const kot = item.kotNumber || 1;
                            if (!acc[kot]) acc[kot] = { items: [], addedAt: item.addedAt || pastOrder.createdAt };
                            acc[kot].items.push(item);
                            return acc;
                          }, {})
                        ).map(([kotNumber, kotData]) => (
                          <div key={`history-kot-${kotNumber}`} className="border-b border-slate-100 last:border-0">
                            <div className="bg-slate-50 text-slate-600 text-[10px] font-bold px-4 py-1 flex justify-between uppercase">
                              <span>KOT - {kotNumber}</span>
                              <span>Time - {new Date(kotData.addedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <div className="divide-y divide-slate-50">
                              {kotData.items.map((item, idx) => (
                                <div key={idx} className="flex px-4 py-2 text-xs">
                                  <div className="flex-1 font-bold text-slate-700">{item.name}</div>
                                  <div className="w-12 text-center font-black text-slate-600">{item.quantity}</div>
                                  <div className="w-16 text-right font-black text-slate-800">₹{item.price * item.quantity}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Total Bar at bottom */}
                      <div className="bg-[#424242] text-white flex justify-between px-4 py-2 mt-auto items-center">
                         <div className="flex gap-4 text-xs font-bold">
                            <label className="flex items-center gap-1"><input type="radio" checked readOnly className="accent-red-500 w-3 h-3"/> <span className="uppercase">{pastOrder.paymentMethod || 'CASH'}</span></label>
                         </div>
                         <div className="bg-[#d32f2f] text-white px-3 py-1 flex items-center gap-2 font-black rounded-sm shadow-sm">
                            <span className="text-[11px] uppercase tracking-wider">Total</span>
                            <span className="text-lg leading-none">₹{pastOrder.grandTotal || pastOrder.totalAmount}</span>
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
}
