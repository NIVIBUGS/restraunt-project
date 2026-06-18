import { useState, useEffect, useMemo } from 'react';
import axiosInstance from '../api/axiosInstance';
import { socket } from '../api/socket';
import Layout from '../components/Layout';
import { useLocation } from 'react-router-dom';

const SplitBillModal = ({ isOpen, onClose, order, grandTotal }) => {
  const [splitType, setSplitType] = useState('portion');
  const [portions, setPortions] = useState(2);
  const [percentages, setPercentages] = useState([{ person: 1, percent: 50 }, { person: 2, percent: 50 }]);
  const [numberOfPeople, setNumberOfPeople] = useState(2);
  const [itemAssignments, setItemAssignments] = useState({});
  
  if (!isOpen || !order) return null;

  const handlePercentageChange = (index, value) => {
    const newPercentages = [...percentages];
    newPercentages[index].percent = Number(value);
    setPercentages(newPercentages);
  };

  const addPerson = () => {
    setPercentages([...percentages, { person: percentages.length + 1, percent: 0 }]);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white p-6 rounded-md w-full max-w-lg shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-[#d32f2f] transition-colors text-xl font-bold">&times;</button>
        <h2 className="text-xl font-black text-slate-900 mb-4 tracking-tight uppercase">Split Bill Calculator</h2>
        
        <div className="flex gap-1 mb-4 p-1 bg-slate-100">
          <button onClick={() => setSplitType('portion')} className={`flex-1 py-1.5 font-bold text-sm transition-all border ${splitType === 'portion' ? 'bg-white text-[#d32f2f] border-[#d32f2f] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Portions</button>
          <button onClick={() => setSplitType('percent')} className={`flex-1 py-1.5 font-bold text-sm transition-all border ${splitType === 'percent' ? 'bg-white text-[#d32f2f] border-[#d32f2f] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Percentage</button>
          <button onClick={() => setSplitType('item')} className={`flex-1 py-1.5 font-bold text-sm transition-all border ${splitType === 'item' ? 'bg-white text-[#d32f2f] border-[#d32f2f] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Item-wise</button>
        </div>

        <div className="bg-slate-50 p-3 border border-slate-200 mb-4 flex justify-between items-center">
          <span className="font-bold text-slate-600 text-sm">Total to Split</span>
          <span className="text-lg font-black text-[#d32f2f]">₹{grandTotal}</span>
        </div>

        {splitType === 'portion' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2 uppercase">Number of People</label>
              <div className="flex items-center gap-4">
                <button onClick={() => setPortions(Math.max(2, portions - 1))} className="w-10 h-10 border border-slate-300 bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-colors text-xl">-</button>
                <span className="text-2xl font-black text-slate-900 w-12 text-center">{portions}</span>
                <button onClick={() => setPortions(portions + 1)} className="w-10 h-10 border border-slate-300 bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-colors text-xl">+</button>
              </div>
            </div>
            <div className="bg-slate-50 p-4 border border-slate-200 text-center mt-4">
              <p className="text-slate-500 font-bold text-[10px] uppercase tracking-wider mb-1">Each Person Pays</p>
              <p className="text-3xl font-black text-[#424242]">₹{(grandTotal / portions).toFixed(2)}</p>
            </div>
          </div>
        )}

        {splitType === 'percent' && (
          <div className="space-y-3">
            {percentages.map((p, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="font-bold text-slate-600 text-sm w-20">Person {p.person}</span>
                <div className="flex-1 relative">
                  <input type="number" value={p.percent} onChange={(e) => handlePercentageChange(idx, e.target.value)} className="w-full p-2 border border-slate-300 focus:border-[#d32f2f] outline-none pr-8 bg-white font-bold" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">%</span>
                </div>
                <div className="w-24 text-right font-black text-slate-900 text-sm">
                  ₹{((grandTotal * p.percent) / 100).toFixed(2)}
                </div>
              </div>
            ))}
            <div className="flex justify-between items-center mt-2">
              <button onClick={addPerson} className="text-[#d32f2f] font-bold text-xs hover:underline">+ Add Person</button>
              <span className={`text-xs font-bold ${percentages.reduce((a, b) => a + b.percent, 0) !== 100 ? 'text-red-500' : 'text-emerald-600'}`}>
                Total: {percentages.reduce((a, b) => a + b.percent, 0)}%
              </span>
            </div>
          </div>
        )}

        {splitType === 'item' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase">Number of People</label>
              <div className="flex items-center gap-2">
                <button onClick={() => setNumberOfPeople(Math.max(2, numberOfPeople - 1))} className="w-8 h-8 border border-slate-300 bg-slate-100 text-slate-600 font-bold hover:bg-slate-200">-</button>
                <span className="font-black text-slate-900 w-8 text-center">{numberOfPeople}</span>
                <button onClick={() => setNumberOfPeople(numberOfPeople + 1)} className="w-8 h-8 border border-slate-300 bg-slate-100 text-slate-600 font-bold hover:bg-slate-200">+</button>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 border border-slate-200 p-1 bg-slate-50">
              {order.items.map(item => (
                <div key={item._id} className="flex items-center justify-between p-2 bg-white border border-slate-100">
                  <div className="flex-1">
                    <p className="font-bold text-xs text-slate-800">{item.name}</p>
                    <p className="text-[10px] text-slate-500">{item.quantity} x ₹{item.price}</p>
                  </div>
                  <select 
                    value={itemAssignments[item._id] || 1}
                    onChange={(e) => setItemAssignments({...itemAssignments, [item._id]: Number(e.target.value)})}
                    className="p-1 border border-slate-300 text-xs font-bold bg-white outline-none focus:border-[#d32f2f]"
                  >
                    {Array.from({ length: numberOfPeople }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>Person {i + 1}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {Array.from({ length: numberOfPeople }).map((_, i) => {
                const personId = i + 1;
                const personItems = order.items.filter(item => (itemAssignments[item._id] || 1) === personId);
                const personSubtotal = personItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                const orderSubtotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                const proportion = orderSubtotal > 0 ? personSubtotal / orderSubtotal : 0;
                const personTotal = grandTotal * proportion;

                return (
                  <div key={personId} className="bg-slate-50 p-2 border border-slate-200 flex justify-between items-center">
                    <span className="text-slate-600 font-bold text-xs">Person {personId}</span>
                    <span className="text-[#424242] font-black text-sm">₹{personTotal.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button onClick={onClose} className="w-full mt-6 bg-[#424242] text-white p-3 font-bold hover:bg-black transition-colors uppercase tracking-wider text-sm shadow-md">Done</button>
      </div>
    </div>
  );
};

const ApplyDiscountModal = ({ isOpen, onClose, subTotal, items, onApply }) => {
  const [discountType, setDiscountType] = useState('percent'); 
  const [discountValue, setDiscountValue] = useState(0);
  const [selectedDiscountItem, setSelectedDiscountItem] = useState('');

  if (!isOpen) return null;

  const handleApply = () => {
    let discountAmt = 0;
    let reason = '';

    if (discountType === 'percent') {
      discountAmt = (subTotal * discountValue) / 100;
      reason = `${discountValue}% Off applied`;
    } else if (discountType === 'flat') {
      discountAmt = Number(discountValue);
      reason = `₹${discountValue} Flat Discount applied`;
    } else if (discountType === 'item') {
      discountAmt = Number(discountValue);
      const selectedItemObj = items.find(i => i._id === selectedDiscountItem);
      const itemName = selectedItemObj ? selectedItemObj.name : 'Item';
      reason = `₹${discountValue} Discount on ${itemName}`;
    } else if (discountType === 'bogo') {
      items.forEach(item => {
        if (item.quantity >= 3) {
          const freeItems = Math.floor(item.quantity / 3);
          discountAmt += (freeItems * item.price);
        }
      });
      reason = 'BOGO (Buy 2 Get 1) applied';
    }

    onApply(discountAmt, discountType, reason);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white p-6 rounded-md w-full max-w-lg shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-[#d32f2f] transition-colors text-xl font-bold">&times;</button>
        <h2 className="text-xl font-black text-slate-900 mb-4 tracking-tight uppercase">Apply Discount</h2>
        
        <div className="flex gap-1 mb-4 p-1 bg-slate-100 overflow-x-auto">
          <button onClick={() => setDiscountType('percent')} className={`flex-1 py-1.5 px-2 font-bold text-xs whitespace-nowrap transition-all border ${discountType === 'percent' ? 'bg-white text-[#00c853] border-[#00c853] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Percentage %</button>
          <button onClick={() => setDiscountType('flat')} className={`flex-1 py-1.5 px-2 font-bold text-xs whitespace-nowrap transition-all border ${discountType === 'flat' ? 'bg-white text-[#00c853] border-[#00c853] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Flat ₹</button>
          <button onClick={() => setDiscountType('item')} className={`flex-1 py-1.5 px-2 font-bold text-xs whitespace-nowrap transition-all border ${discountType === 'item' ? 'bg-white text-[#00c853] border-[#00c853] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Item</button>
          <button onClick={() => setDiscountType('bogo')} className={`flex-1 py-1.5 px-2 font-bold text-xs whitespace-nowrap transition-all border ${discountType === 'bogo' ? 'bg-white text-[#00c853] border-[#00c853] shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>BOGO</button>
        </div>

        <div className="bg-slate-50 p-3 border border-slate-200 mb-4 flex justify-between items-center">
          <span className="font-bold text-slate-600 text-sm">Subtotal</span>
          <span className="text-lg font-black text-slate-900">₹{subTotal}</span>
        </div>

        {(discountType === 'percent' || discountType === 'flat') && (
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase">Enter Discount {discountType === 'percent' ? 'Percentage' : 'Amount'}</label>
            <div className="relative">
              {discountType === 'flat' && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>}
              <input 
                type="number" 
                value={discountValue} 
                onChange={(e) => setDiscountValue(e.target.value)} 
                className={`w-full p-3 border border-slate-300 focus:border-[#00c853] outline-none text-base font-black bg-white ${discountType === 'flat' ? 'pl-8' : ''}`} 
              />
              {discountType === 'percent' && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">%</span>}
            </div>
            
            <div className="bg-[#f1f8e9] p-4 border border-[#c5e1a5] text-center mt-4">
              <p className="text-[#33691e] font-bold text-[10px] uppercase tracking-wider mb-1">Discount Amount</p>
              <p className="text-3xl font-black text-[#1b5e20]">
                ₹{discountType === 'percent' ? ((subTotal * discountValue) / 100).toFixed(2) : Number(discountValue).toFixed(2)}
              </p>
            </div>
          </div>
        )}

        {discountType === 'item' && (
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase">Select Item</label>
            <select 
              value={selectedDiscountItem}
              onChange={(e) => setSelectedDiscountItem(e.target.value)}
              className="w-full p-3 border border-slate-300 focus:border-[#00c853] outline-none text-sm font-bold bg-white"
            >
              <option value="">-- Select an Item --</option>
              {items.map((item) => (
                <option key={item._id} value={item._id}>{item.name} (Qty: {item.quantity}, Price: ₹{item.price})</option>
              ))}
            </select>

            <label className="block text-xs font-bold text-slate-700 mt-3 uppercase">Discount Amount (Flat ₹)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
              <input 
                type="number" 
                value={discountValue} 
                onChange={(e) => setDiscountValue(e.target.value)} 
                className="w-full p-3 border border-slate-300 focus:border-[#00c853] outline-none text-base font-black pl-8 bg-white" 
              />
            </div>
            
            <div className="bg-[#f1f8e9] p-4 border border-[#c5e1a5] text-center mt-4">
              <p className="text-[#33691e] font-bold text-[10px] uppercase tracking-wider mb-1">Discount Amount</p>
              <p className="text-3xl font-black text-[#1b5e20]">
                ₹{Number(discountValue).toFixed(2)}
              </p>
            </div>
          </div>
        )}

        {discountType === 'bogo' && (
          <div className="bg-[#f1f8e9] p-4 border border-[#c5e1a5] text-center">
            <p className="text-[#33691e] font-bold text-sm">Buy 2 Get 1 Free will be applied automatically for items with quantity 3 or more.</p>
          </div>
        )}

        <div className="flex gap-2 mt-6">
          <button onClick={onClose} className="flex-1 bg-slate-100 text-slate-700 p-3 font-bold hover:bg-slate-200 transition-colors border border-slate-300 uppercase tracking-wider text-sm">Cancel</button>
          <button onClick={handleApply} className="flex-1 bg-[#00c853] text-white p-3 font-bold hover:bg-[#00e676] transition-colors shadow-md uppercase tracking-wider text-sm border border-[#00c853]">Apply</button>
        </div>
      </div>
    </div>
  );
};


export default function Billing() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const location = useLocation();

  const [paymentMethod, setPaymentMethod] = useState('cash'); 
  const [partPayment, setPartPayment] = useState({ cash: 0, card: 0, other: 0, due: 0 });
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '' });

  const [showSplitModal, setShowSplitModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [discountData, setDiscountData] = useState({ amount: 0, type: 'none', reason: '' });

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axiosInstance.get('/order/active');
        setOrders(res.data);
        
        if (location.state?.tableId) {
          const targetOrder = res.data.find(o => (o.tableId?._id || o.tableId) === location.state.tableId);
          if (targetOrder) setSelectedOrder(targetOrder);
        }
      } catch (error) {
        console.error(error);
      }
    };
    fetchOrders();

    socket.on('order_status_update', (order) => {
      if (order.status === 'completed') {
        setOrders(prev => prev.filter(o => o._id !== order._id));
        if (selectedOrder?._id === order._id) setSelectedOrder(null);
      } else {
        setOrders(prev => prev.map(o => o._id === order._id ? order : o));
      }
    });
    return () => {
      socket.off('order_status_update');
    };
  }, [location.state]);

  const handleOrderSelect = (order) => {
    setSelectedOrder(order);
    setPaymentMethod('cash');
    setPartPayment({ cash: 0, card: 0, other: 0, due: 0 });
    setCustomerInfo({ name: '', phone: '' });
    setDiscountData({ amount: order.discountAmount || 0, type: order.discountType || 'none', reason: order.discountReason || '' });
  };

  const handlePartPaymentChange = (field, value) => {
    setPartPayment(prev => ({ ...prev, [field]: Number(value) }));
  };

  const handleApplyDiscount = (amount, type, reason) => {
    setDiscountData({ amount, type, reason });
  };

  const currentSubTotal = useMemo(() => {
    if (!selectedOrder) return 0;
    return selectedOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }, [selectedOrder]);

  const taxRate = 5; 
  const taxAmount = useMemo(() => {
    const amountAfterDiscount = Math.max(0, currentSubTotal - discountData.amount);
    return (amountAfterDiscount * taxRate) / 100;
  }, [currentSubTotal, discountData.amount]);

  const payableAmount = useMemo(() => {
    return Math.max(0, currentSubTotal - discountData.amount + taxAmount);
  }, [currentSubTotal, discountData.amount, taxAmount]);

  const handleCheckout = async () => {
    if (!selectedOrder) return;
    try {
      let paymentDetails = { ...customerInfo };
      let paymentStatus = 'paid';

      if (paymentMethod === 'part') {
        paymentDetails = { ...paymentDetails, cashAmount: partPayment.cash, cardAmount: partPayment.card, otherAmount: partPayment.other, dueAmount: partPayment.due };
        const totalPaid = partPayment.cash + partPayment.card + partPayment.other;
        if (totalPaid < payableAmount) paymentStatus = 'partially_paid';
        if (partPayment.due > 0) paymentStatus = 'due';
      } else if (paymentMethod === 'due') {
        paymentDetails.dueAmount = payableAmount;
        paymentStatus = 'due';
      }

      await axiosInstance.put(`/order/${selectedOrder._id}/checkout`, {
        paymentMethod,
        paymentStatus,
        paymentDetails,
        subTotal: currentSubTotal,
        totalAmount: payableAmount,
        discountAmount: discountData.amount,
        discountType: discountData.type,
        discountReason: discountData.reason,
        taxAmount,
        taxRate
      });
      alert('Checkout successful! Bill closed.');
      setSelectedOrder(null);
      setDiscountData({ amount: 0, type: 'none', reason: '' });
    } catch (error) {
      alert('Error during checkout');
    }
  };

  const displayedOrders = location.state?.tableId 
    ? orders.filter(o => (o.tableId?._id || o.tableId) === location.state.tableId)
    : orders;

  const handlePrint = () => {
    window.print();
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Remove this item from the order?')) return;
    try {
      await axiosInstance.delete(`/order/${selectedOrder._id}/item/${itemId}`);
    } catch (error) {
      alert('Error removing item');
    }
  };

  return (
    <Layout>
      <div className="print:hidden flex justify-between items-end mb-4 border-b border-gray-300 pb-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#424242] uppercase">Billing & Checkout</h1>
          <p className="text-gray-500 font-bold text-xs">MANAGE PAYMENTS & RECEIPTS</p>
        </div>
      </div>

      <div className="print:hidden flex gap-4 h-[calc(100vh-140px)]">
        {/* Orders List */}
        <div className="w-1/3 bg-white shadow-sm border border-slate-300 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-300 bg-[#eaebed]">
            <h2 className="font-black text-[#424242] text-xs uppercase tracking-wider">Active Bills</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-[#f4f5f7]">
            {displayedOrders.map(order => (
              <div 
                key={order._id}
                onClick={() => handleOrderSelect(order)}
                className={`p-3 cursor-pointer transition-all border-l-4 ${selectedOrder?._id === order._id ? 'bg-white border-[#d32f2f] shadow-md border-t border-r border-b border-slate-200' : 'bg-white border-transparent hover:border-slate-300 border-t border-r border-b border-slate-100 text-slate-800 hover:shadow-sm'}`}
              >
                <div className="flex justify-between items-center mb-1.5">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border ${selectedOrder?._id === order._id ? 'bg-red-50 text-[#d32f2f] border-red-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                    {order.isParcel ? 'Parcel' : 'Dine-In'}
                  </span>
                  <span className="font-bold text-[10px] text-slate-500">
                    {new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
                <div className="flex justify-between items-end">
                  <h3 className={`font-black text-sm ${selectedOrder?._id === order._id ? 'text-[#d32f2f]' : 'text-[#424242]'}`}>
                    {order.isParcel ? 'Takeaway' : `Table ${order.tableId?.tableNumber || '?'}`}
                  </h3>
                  <span className={`font-black text-base ${selectedOrder?._id === order._id ? 'text-slate-900' : 'text-slate-700'}`}>₹{order.totalAmount}</span>
                </div>
              </div>
            ))}
            {displayedOrders.length === 0 && (
              <div className="text-center p-8 text-slate-400 font-bold text-xs uppercase">No active orders</div>
            )}
          </div>
        </div>

        {/* Invoice Detail */}
        <div className="w-2/3 bg-white shadow-sm border border-slate-300 flex flex-col overflow-hidden relative">
          {!selectedOrder ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-300 bg-[#f8f9fa]">
              <span className="text-5xl mb-3 opacity-50">🧾</span>
              <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Select an order</p>
            </div>
          ) : (
            <>
              <div className="p-3 border-b border-slate-300 bg-white flex justify-between items-center shrink-0">
                <div>
                  <h2 className="text-lg font-black text-[#424242] tracking-tight uppercase">Invoice Details</h2>
                  <p className="text-[10px] font-bold text-[#d32f2f] mt-0.5 uppercase tracking-wider">
                    {selectedOrder.isParcel ? 'Parcel Order' : `Table ${selectedOrder.tableId?.tableNumber}`} • #{selectedOrder._id.slice(-6).toUpperCase()}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 mt-0.5">
                    Time: {new Date(selectedOrder.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setShowSplitModal(true)} className="bg-white text-blue-600 px-3 py-1.5 border border-blue-600 text-[11px] font-bold hover:bg-blue-50 transition-colors shadow-sm uppercase tracking-wider">
                    Split Bill
                  </button>
                  <button onClick={() => setShowDiscountModal(true)} className="bg-white text-[#00c853] px-3 py-1.5 border border-[#00c853] text-[11px] font-bold hover:bg-green-50 transition-colors shadow-sm uppercase tracking-wider">
                    % Discount
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-[#fdfdfd] custom-scrollbar">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#eaebed] sticky top-0 z-10">
                    <tr className="border-b border-slate-300 text-slate-600 text-[10px] font-black uppercase tracking-wider">
                      <th className="py-2 pl-4">Item Name</th>
                      <th className="py-2 text-center w-16">Qty</th>
                      <th className="py-2 text-right w-20">Price</th>
                      <th className="py-2 text-right w-24 pr-4">Total</th>
                    </tr>
                  </thead>
                  {Object.entries(
                    selectedOrder.items.reduce((acc, item) => {
                      const kot = item.kotNumber || 1;
                      if (!acc[kot]) acc[kot] = { items: [], addedAt: item.addedAt || selectedOrder.createdAt };
                      acc[kot].items.push(item);
                      return acc;
                    }, {})
                  ).map(([kotNumber, kotData]) => (
                    <tbody key={`kot-${kotNumber}`} className="divide-y divide-slate-100 text-slate-800 font-bold">
                      <tr className="bg-slate-100">
                        <td colSpan="4" className="py-1 px-4 text-[10px] text-slate-600 font-black uppercase tracking-wider">
                          KOT - {kotNumber} <span className="ml-2 font-bold text-slate-500 normal-case">({new Date(kotData.addedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})})</span>
                        </td>
                      </tr>
                      {kotData.items.map(item => (
                        <tr key={item._id} className="group hover:bg-red-50/50 transition-colors relative">
                          <td className="py-2.5 pl-4 flex flex-col justify-center">
                             <div className="flex items-center gap-2">
                               {item.name}
                               <button onClick={() => handleDeleteItem(item._id)} className="text-[#d32f2f] opacity-0 group-hover:opacity-100 transition-opacity bg-white border border-red-200 px-1 rounded text-[10px]" title="Remove Item">✕</button>
                             </div>
                             {item.notes && <span className="text-[9px] text-slate-500 italic mt-0.5">Note: {item.notes}</span>}
                          </td>
                          <td className="py-2.5 text-center text-[11px]">{item.quantity}</td>
                          <td className="py-2.5 text-right text-[11px]">₹{item.price}</td>
                          <td className="py-2.5 text-right font-black text-slate-900 pr-4">₹{item.price * item.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>

              <div className="bg-white border-t border-slate-300 p-3 shrink-0 shadow-[0_-5px_15px_rgba(0,0,0,0.03)] z-20">
                <div className="flex justify-between items-end mb-3 gap-4">
                   <div className="flex-1">
                      <h3 className="font-black text-[#424242] mb-1.5 text-[10px] uppercase tracking-wider">Payment Method</h3>
                      <div className="flex gap-1.5 flex-wrap">
                        {['cash', 'card', 'other', 'due', 'part'].map(method => (
                          <button
                            key={method}
                            onClick={() => setPaymentMethod(method)}
                            className={`min-w-[70px] py-2 px-2 font-black text-[10px] transition-all border ${paymentMethod === method ? 'bg-[#424242] text-white border-[#424242] shadow-sm' : 'bg-[#f4f5f7] text-slate-600 border-slate-200 hover:border-slate-400 hover:bg-slate-50'}`}
                          >
                            {method.toUpperCase()}
                          </button>
                        ))}
                      </div>
                   </div>

                  <div className="w-64 space-y-1 bg-[#fffde7] p-2.5 border border-[#fff59d] shadow-sm">
                    <div className="flex justify-between text-slate-600 font-bold text-[11px]">
                      <span>Subtotal</span>
                      <span>₹{currentSubTotal.toFixed(2)}</span>
                    </div>
                    {discountData.amount > 0 && (
                      <div className="flex justify-between text-[#d32f2f] font-bold text-[11px]">
                        <span>Discount ({discountData.type})</span>
                        <span>- ₹{discountData.amount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600 font-bold text-[11px]">
                      <span>GST (5%)</span>
                      <span>+ ₹{taxAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-base font-black text-[#424242] pt-1 border-t border-[#fff59d] mt-1">
                      <span>Total</span>
                      <span>₹{payableAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {paymentMethod === 'part' && (
                  <div className="grid grid-cols-4 gap-2 mb-3 bg-slate-50 p-2 border border-slate-200">
                    <div><label className="text-[9px] font-black text-slate-500 mb-1 block uppercase">Cash</label><input type="number" value={partPayment.cash} onChange={e => handlePartPaymentChange('cash', e.target.value)} className="w-full p-1.5 border border-slate-300 outline-none focus:border-[#424242] font-bold text-xs bg-white text-center" /></div>
                    <div><label className="text-[9px] font-black text-slate-500 mb-1 block uppercase">Card</label><input type="number" value={partPayment.card} onChange={e => handlePartPaymentChange('card', e.target.value)} className="w-full p-1.5 border border-slate-300 outline-none focus:border-[#424242] font-bold text-xs bg-white text-center" /></div>
                    <div><label className="text-[9px] font-black text-slate-500 mb-1 block uppercase">Other</label><input type="number" value={partPayment.other} onChange={e => handlePartPaymentChange('other', e.target.value)} className="w-full p-1.5 border border-slate-300 outline-none focus:border-[#424242] font-bold text-xs bg-white text-center" /></div>
                    <div><label className="text-[9px] font-black text-[#d32f2f] mb-1 block uppercase">Due</label><input type="number" value={partPayment.due} onChange={e => handlePartPaymentChange('due', e.target.value)} className="w-full p-1.5 border border-[#ffcdd2] outline-none focus:border-[#d32f2f] font-bold text-xs bg-red-50 text-[#d32f2f] text-center" /></div>
                  </div>
                )}

                {(paymentMethod === 'due' || paymentMethod === 'part') && (
                  <div className="grid grid-cols-2 gap-2 mb-3 bg-red-50 p-2 border border-red-200">
                    <div>
                      <label className="text-[9px] font-black text-[#d32f2f] mb-1 block uppercase">Customer Name *</label>
                      <input type="text" value={customerInfo.name} onChange={e => setCustomerInfo({...customerInfo, name: e.target.value})} className="w-full p-1.5 border border-red-200 outline-none focus:border-[#d32f2f] font-bold text-xs bg-white" placeholder="Required" />
                    </div>
                    <div>
                      <label className="text-[9px] font-black text-[#d32f2f] mb-1 block uppercase">Customer Phone *</label>
                      <input type="text" value={customerInfo.phone} onChange={e => setCustomerInfo({...customerInfo, phone: e.target.value})} className="w-full p-1.5 border border-red-200 outline-none focus:border-[#d32f2f] font-bold text-xs bg-white" placeholder="Required" />
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={handlePrint} className="bg-slate-100 text-slate-700 px-5 py-2.5 font-black hover:bg-slate-200 transition-colors border border-slate-300 text-[11px] uppercase tracking-wider">Print Bill</button>
                  <button onClick={handleCheckout} className="flex-1 bg-[#d32f2f] hover:bg-red-800 text-white px-5 py-2.5 font-black text-sm transition-colors border border-[#d32f2f] uppercase tracking-wider shadow-sm">Checkout & Settle</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <SplitBillModal 
        isOpen={showSplitModal} 
        onClose={() => setShowSplitModal(false)} 
        order={selectedOrder} 
        grandTotal={payableAmount} 
      />

      <ApplyDiscountModal 
        isOpen={showDiscountModal}
        onClose={() => setShowDiscountModal(false)}
        subTotal={currentSubTotal}
        items={selectedOrder?.items || []}
        onApply={handleApplyDiscount}
      />

      {/* Printable Receipt (Hidden by default, shown on print) */}
      {selectedOrder && (
        <div className="hidden print:flex fixed inset-0 bg-white z-[9999] p-4 text-black flex-col items-center justify-start" style={{ width: '80mm', fontFamily: 'monospace', margin: '0 auto' }}>
          <div className="text-center mb-3 w-full">
            <h1 className="text-2xl font-bold uppercase tracking-wider">HOTEL QUAN</h1>
            <p className="text-xs mt-1">123 Main Street, City Center</p>
            <p className="text-xs">Ph: +91 9876543210</p>
            <p className="text-[10px] mt-1 font-bold">FSSAI: 12345678901234</p>
            
            <div className="border-b-2 border-dashed border-black my-2 w-full"></div>
            
            <div className="flex justify-between text-xs font-bold w-full">
              <span>{new Date(selectedOrder.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
              <span>{selectedOrder.isParcel ? 'PARCEL' : `TABLE ${selectedOrder.tableId?.tableNumber}`}</span>
            </div>
            
            <div className="border-b-2 border-dashed border-black my-2 w-full"></div>
          </div>
          
          <table className="w-full text-xs mb-2">
            <thead>
              <tr className="text-left">
                <th className="pb-1 font-bold">ITEM</th>
                <th className="pb-1 text-center font-bold">QTY</th>
                <th className="pb-1 text-right font-bold">AMT</th>
              </tr>
            </thead>
            <tbody>
              {selectedOrder.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1 uppercase max-w-[40mm] truncate pr-1">{item.name}</td>
                  <td className="py-1 text-center">{item.quantity}</td>
                  <td className="py-1 text-right">{Math.round(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t-2 border-dashed border-black pt-2 w-full text-xs space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{currentSubTotal.toFixed(2)}</span>
            </div>
            {discountData.amount > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{discountData.amount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>CGST (2.5%)</span>
              <span>+{(taxAmount / 2).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>SGST (2.5%)</span>
              <span>+{(taxAmount / 2).toFixed(2)}</span>
            </div>
            
            <div className="border-t border-black my-1"></div>
            
            <div className="flex justify-between font-black text-lg pt-1">
              <span>GRAND TOTAL</span>
              <span>Rs. {Math.round(payableAmount)}</span>
            </div>
          </div>
          
          <div className="border-t-2 border-dashed border-black mt-3 w-full"></div>

          <div className="text-center mt-4 w-full flex flex-col items-center">
            <p className="text-xs font-bold mb-2">SCAN TO PAY</p>
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=upi://pay?pa=hotelquan@upi&pn=Hotel%20Quan&am=${Math.round(payableAmount)}`} 
              alt="UPI QR Code" 
              className="w-24 h-24 mb-2 mix-blend-multiply"
            />
            <p className="text-[10px] uppercase font-bold mt-2">Thank you for dining with us!</p>
            <p className="text-[10px] uppercase">Please Visit Again</p>
          </div>
        </div>
      )}

    </Layout>
  );
}
