import { useState, useEffect, useRef, useMemo } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function Parcel() {
  const [menus, setMenus] = useState([]);
  const [cart, setCart] = useState([]);
  const [listening, setListening] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [orderType, setOrderType] = useState('Pick Up');
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const itemsContainerRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const menuRes = await axiosInstance.get('/menu');
        const menusData = menuRes.data.menus || menuRes.data;
        setMenus(menusData.filter(m => m.isAvailable));
      } catch (error) {
        console.error(error);
      }
    };
    fetchData();
  }, []);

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
      return [...prev, { ...item, quantity: 1 }];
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

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(i => i._id !== id));
  };

  const placeOrder = async () => {
    if (cart.length === 0) return;
    try {
      const orderItems = cart.map(item => ({
        menuItem: item._id,
        name: item.name,
        quantity: item.quantity,
        price: item.price
      }));
      
      await axiosInstance.post('/order', { 
        isParcel: orderType !== 'Dine In', 
        items: orderItems 
      });
      
      alert('Order placed successfully!');
      setCart([]);
      setSearchQuery('');
    } catch (error) {
      alert('Error placing order');
    }
  };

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
                const borderColor = borderColors[item.name.length % borderColors.length]; // Deterministic random color
                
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
             <button onClick={() => setOrderType('Dine In')} className={`flex-1 text-[13px] font-bold transition-colors ${orderType === 'Dine In' ? 'bg-[#d32f2f]' : 'hover:bg-[#555]'}`}>Dine In</button>
             <button onClick={() => setOrderType('Delivery')} className={`flex-1 text-[13px] font-bold border-l border-[#555] transition-colors ${orderType === 'Delivery' ? 'bg-[#d32f2f]' : 'hover:bg-[#555]'}`}>Delivery</button>
             <button onClick={() => setOrderType('Pick Up')} className={`flex-1 text-[13px] font-bold border-l border-[#555] transition-colors ${orderType === 'Pick Up' ? 'bg-[#d32f2f]' : 'hover:bg-[#555]'}`}>Pick Up</button>
          </div>

          {/* Table Info Bar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-white shrink-0 shadow-sm z-10 h-14">
             <div className="flex items-center gap-6 text-gray-500 text-lg">
               <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Table Info">🪑</span>
               <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Customer Info">👤</span>
               <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Guests">👥</span>
               <span className="cursor-pointer hover:text-gray-800 transition-colors" title="Notes">📝</span>
             </div>
             <div className="bg-amber-400 text-amber-900 text-[11px] font-black px-3 py-1.5 rounded uppercase tracking-wider">
                {orderType === 'Dine In' ? 'Ground Floor' : orderType}
             </div>
          </div>

          {/* Cart Items Header */}
          <div className="flex px-4 py-2.5 bg-gray-100 text-[10px] font-black text-gray-500 border-b border-gray-200 uppercase tracking-wider shrink-0">
            <div className="flex-1">Items</div>
            <div className="w-24 text-center">Check Items</div>
            <div className="w-16 text-center">Qty.</div>
            <div className="w-20 text-right">Price</div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto bg-white custom-scrollbar">
            {cart.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-gray-400">
                 <div className="w-24 h-24 flex items-center justify-center mb-2 opacity-30">
                   <span className="text-6xl">🍽️</span>
                 </div>
                 <p className="font-bold text-gray-500 text-lg">No Item Selected</p>
                 <p className="text-xs text-gray-400 mt-1">Please Select Item from Left Menu Item</p>
               </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {cart.map((item, idx) => (
                  <div key={idx} className="flex px-4 py-3 hover:bg-blue-50/30 transition-colors group">
                    <div className="flex-1 pr-2 flex items-center">
                       <p className="text-[13px] font-bold text-gray-800 leading-snug">{item.name}</p>
                    </div>
                    <div className="w-24 flex items-center justify-center">
                      {/* Check items placeholder icon */}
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
                ))}
              </div>
            )}
          </div>

          {/* Bottom Actions Area */}
          <div className="bg-[#424242] text-white flex flex-col shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.1)]">
             {/* Options row */}
             <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#555]">
                <button className="bg-[#d32f2f] hover:bg-red-700 px-3 py-1.5 rounded text-[11px] font-bold shadow-sm transition-colors">Bogo Offer</button>
                <button className="bg-[#d32f2f] hover:bg-red-700 px-3 py-1.5 rounded text-[11px] font-bold shadow-sm transition-colors">Split</button>
                <label className="flex items-center gap-2 ml-2 text-[11px] font-bold cursor-pointer hover:text-gray-200 transition-colors">
                  <input type="checkbox" className="w-3.5 h-3.5 accent-[#d32f2f] rounded-sm cursor-pointer" />
                  Complimentary
                </label>
                <div className="ml-auto text-yellow-400 font-bold text-sm px-2 flex items-baseline gap-1">
                  Total <span className="text-2xl ml-1">{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}</span>
                </div>
             </div>

             {/* Payment Methods */}
             <div className="flex items-center justify-between px-4 py-3 border-b border-[#555] text-[12px] font-bold">
                {['Cash', 'Card', 'Due', 'Other', 'Part'].map(mode => (
                  <label key={mode} className="flex items-center gap-1.5 cursor-pointer hover:text-gray-300 transition-colors">
                    <input type="radio" name="payMode" defaultChecked={mode === 'Cash'} className="accent-white w-3.5 h-3.5 cursor-pointer" /> 
                    {mode}
                  </label>
                ))}
             </div>

             <div className="flex items-center justify-between px-4 py-2.5 text-[11px] font-bold text-gray-300">
               <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors">
                 <input type="checkbox" className="w-3 h-3 accent-[#d32f2f] rounded-sm cursor-pointer" /> It's Paid
               </label>
               <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors">
                 <input type="checkbox" defaultChecked className="w-3 h-3 accent-[#d32f2f] rounded-sm cursor-pointer" /> Loyalty
               </label>
               <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors">
                 <input type="checkbox" defaultChecked className="w-3 h-3 accent-[#d32f2f] rounded-sm cursor-pointer" /> Send Feedback SMS
               </label>
             </div>

             {/* Action Buttons */}
             <div className="grid grid-cols-[1fr_1fr_1fr_1.5fr] gap-1.5 px-3 pb-3">
                <button onClick={placeOrder} className="bg-[#d32f2f] hover:bg-red-700 text-white font-bold text-[11px] py-2.5 rounded shadow-sm transition-colors uppercase tracking-wider col-span-4 flex">
                  <div className="flex-1 border-r border-red-800/50">Save</div>
                  <div className="flex-1 border-r border-red-800/50">Save & Print</div>
                  <div className="flex-1 border-r border-red-800/50">Save & eBill</div>
                  <div className="flex-[0.5] border-r border-red-800/50 bg-[#374151] hover:bg-gray-800">KOT</div>
                  <div className="flex-[0.5] border-r border-red-800/50 bg-[#374151] hover:bg-gray-800 text-[9px] leading-tight flex items-center justify-center">KOT & Print</div>
                  <div className="flex-[0.5] bg-transparent text-gray-300 hover:text-white hover:bg-[#555]">Hold</div>
                </button>
             </div>
          </div>
        </div>

      </div>
    </Layout>
  );
}
