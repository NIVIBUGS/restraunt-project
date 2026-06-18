import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';
import { useNavigate } from 'react-router-dom';

export default function TableManagement() {
  const [tables, setTables] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [newTable, setNewTable] = useState({ tableNumber: '', capacity: 4 });
  const [bulkData, setBulkData] = useState({ prefix: '', startNumber: 1, count: 5, capacity: 4 });
  const [reserveData, setReserveData] = useState({ customerName: '', customerPhone: '', reservationTime: '', reservationDate: '' });
  const navigate = useNavigate();

  const fetchTables = async () => {
    try {
      const res = await axiosInstance.get('/table');
      setTables(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchTables();
    const interval = setInterval(fetchTables, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleAddTable = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/table', newTable);
      setShowModal(false);
      setNewTable({ tableNumber: '', capacity: 4 });
      fetchTables();
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding table');
    }
  };

  const handleBulkAdd = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/table/bulk', bulkData);
      setShowBulkModal(false);
      fetchTables();
    } catch (error) {
      alert('Error bulk adding tables');
    }
  };

  const handleReserveTable = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.put(`/table/${selectedTableId}/reserve`, reserveData);
      setShowReserveModal(false);
      setReserveData({ customerName: '', customerPhone: '', reservationTime: '', reservationDate: '' });
      fetchTables();
      alert('Table reserved successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Error reserving table');
    }
  };

  const generateQRCode = (tableId) => {
    const url = `http://localhost:5173/?table=${tableId}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(url)}`;
  };

  const getTableStatusColor = (status) => {
    switch (status) {
      case 'vacant': return 'bg-[#f5f5f5] border-dashed border-gray-300 text-gray-700'; // Blank Table
      case 'occupied': return 'bg-[#fff59d] border-solid border-yellow-400 text-gray-900 shadow-sm'; // Running KOT Table (yellow)
      case 'reserved': return 'bg-[#ffcc80] border-solid border-orange-400 text-gray-900 shadow-sm'; // Reserved/Paid
      default: return 'bg-[#f5f5f5] border-dashed border-gray-300';
    }
  };

  // For visual floor grouping, we'll extract a prefix or just group them into Ground Floor if none
  const floors = tables.reduce((acc, table) => {
    let floor = "Ground Floor";
    if (table.tableNumber.toLowerCase().includes('b') || table.tableNumber.toLowerCase().startsWith('base')) floor = "Basement";
    if (table.tableNumber.toLowerCase().includes('hall') || table.tableNumber.toLowerCase().startsWith('p')) floor = "Party Hall";
    
    if (!acc[floor]) acc[floor] = [];
    acc[floor].push(table);
    return acc;
  }, {});

  // Ensure consistent floor ordering
  const floorOrder = ["Ground Floor", "Basement", "Party Hall"];
  const sortedFloors = Object.keys(floors).sort((a, b) => {
    return (floorOrder.indexOf(a) !== -1 ? floorOrder.indexOf(a) : 99) - 
           (floorOrder.indexOf(b) !== -1 ? floorOrder.indexOf(b) : 99);
  });

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-60px)] -m-8 bg-white overflow-hidden">
        {/* Top Header Row */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 shrink-0">
          <div className="font-bold text-gray-700">Table View</div>
          <div className="flex items-center gap-2">
             <button onClick={() => setShowQRModal(true)} className="bg-slate-700 hover:bg-slate-800 text-white px-4 py-1.5 rounded font-bold text-sm shadow-sm transition-colors">View QRs</button>
             <button onClick={() => setShowBulkModal(true)} className="bg-[#d32f2f] hover:bg-red-700 text-white px-4 py-1.5 rounded font-bold text-sm shadow-sm transition-colors">+ Bulk Add</button>
             <button onClick={() => setShowModal(true)} className="bg-[#d32f2f] hover:bg-red-700 text-white px-4 py-1.5 rounded font-bold text-sm shadow-sm transition-colors">+ Add Table</button>
          </div>
        </div>

        {/* Second Header Row (Legends & Actions) */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 shrink-0 bg-gray-50/50">
          <div className="flex gap-2">
            <button className="bg-[#d32f2f] hover:bg-red-700 text-white px-4 py-1.5 rounded font-bold text-xs shadow-sm transition-colors">+ Table Reservation</button>
            <button className="bg-[#d32f2f] hover:bg-red-700 text-white px-4 py-1.5 rounded font-bold text-xs shadow-sm transition-colors">+ Contactless</button>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-medium text-gray-600">
            <div className="flex items-center gap-2 bg-gray-200 rounded px-2 py-1">
              <span className="w-8 h-4 bg-white border border-gray-300 rounded shadow-inner"></span>
              <span className="font-bold">Move KOT / Items</span>
            </div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#f5f5f5] border border-gray-300 rounded-sm"></span> Blank Table</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#81d4fa] rounded-sm"></span> Running Table</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#a5d6a7] rounded-sm"></span> Printed Table</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#ffcc80] rounded-sm"></span> Paid Table</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#fff59d] rounded-sm"></span> Running KOT Table</div>
          </div>
        </div>

        {/* Tables Area */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          {sortedFloors.map(floor => (
            <div key={floor} className="mb-8">
              <h2 className="text-[#d32f2f] font-bold text-sm uppercase mb-4 border-b border-red-100 pb-1">{floor}</h2>
              <div className="flex flex-wrap gap-4">
                {floors[floor].map(table => (
                  <div 
                    key={table._id}
                    onClick={() => navigate(`/table-order/${table._id}`)}
                    className={`w-20 h-20 rounded-lg flex flex-col items-center justify-center cursor-pointer transition-transform hover:scale-105 ${getTableStatusColor(table.status)} border-2 relative group`}
                  >
                    <span className="font-bold text-lg">{table.tableNumber.replace(/[^0-9]/g, '') || table.tableNumber}</span>
                    {table.status !== 'vacant' && (
                      <div className="text-[10px] font-bold opacity-75 mt-1 bg-white/50 px-1 rounded">₹ {table.totalAmount || 0}</div>
                    )}
                    
                    {/* Hover Actions */}
                    <div className="absolute -bottom-8 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                      Cap: {table.capacity} | {table.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {tables.length === 0 && (
            <div className="text-center p-12 text-gray-400 font-medium border-2 border-dashed border-gray-200 rounded-xl">
              No tables configured. Use "+ Add Table" or "+ Bulk Add" to create your layout.
            </div>
          )}
        </div>
      </div>

      {/* Modals remain mostly unchanged but styled */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-96 shadow-2xl border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 tracking-tight">Add New Table</h2>
            <form onSubmit={handleAddTable} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Table Number</label>
                <input type="text" value={newTable.tableNumber} onChange={e => setNewTable({...newTable, tableNumber: e.target.value})} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Capacity</label>
                <input type="number" value={newTable.capacity} onChange={e => setNewTable({...newTable, capacity: e.target.value})} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required min="1" />
              </div>
              <div className="flex gap-3 mt-6">
                 <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg font-bold hover:bg-slate-200 transition-colors">Cancel</button>
                 <button type="submit" className="flex-1 bg-[#d32f2f] text-white py-2 rounded-lg font-bold hover:bg-red-700 transition-colors shadow-md">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-96 shadow-2xl border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 tracking-tight">Bulk Add Tables</h2>
            <form onSubmit={handleBulkAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Prefix (e.g., T-)</label>
                <input type="text" value={bulkData.prefix} onChange={e => setBulkData({...bulkData, prefix: e.target.value})} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Start No.</label>
                  <input type="number" value={bulkData.startNumber} onChange={e => setBulkData({...bulkData, startNumber: Number(e.target.value)})} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Count</label>
                  <input type="number" value={bulkData.count} onChange={e => setBulkData({...bulkData, count: Number(e.target.value)})} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Capacity</label>
                <input type="number" value={bulkData.capacity} onChange={e => setBulkData({...bulkData, capacity: Number(e.target.value)})} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required min="1" />
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowBulkModal(false)} className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg font-bold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 bg-[#d32f2f] text-white py-2 rounded-lg font-bold hover:bg-red-700 transition-colors shadow-md">Generate</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReserveModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-96 shadow-2xl border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 tracking-tight">Reserve Table</h2>
            <form onSubmit={handleReserveTable} className="space-y-4">
              {/* Similar fields as original just styled tighter */}
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Customer Name</label><input type="text" value={reserveData.customerName} onChange={e => setReserveData({...reserveData, customerName: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Phone</label><input type="text" value={reserveData.customerPhone} onChange={e => setReserveData({...reserveData, customerPhone: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-bold text-slate-700 mb-1">Date</label><input type="date" value={reserveData.reservationDate} onChange={e => setReserveData({...reserveData, reservationDate: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required /></div>
                <div><label className="block text-sm font-bold text-slate-700 mb-1">Time</label><input type="time" value={reserveData.reservationTime} onChange={e => setReserveData({...reserveData, reservationTime: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#d32f2f] outline-none bg-slate-50" required /></div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowReserveModal(false)} className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg font-bold">Cancel</button>
                <button type="submit" className="flex-1 bg-[#d32f2f] text-white py-2 rounded-lg font-bold">Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showQRModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-[80vw] max-h-[80vh] flex flex-col shadow-2xl border border-slate-100">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Table QR Codes</h2>
              <button onClick={() => setShowQRModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 p-2">
                {tables.map(table => (
                  <div key={table._id} className="flex flex-col items-center bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <img src={generateQRCode(table._id)} alt={`QR for ${table.tableNumber}`} className="w-24 h-24 mix-blend-multiply mb-3" />
                    <span className="font-bold text-slate-800 text-center text-sm mb-3">Table {table.tableNumber}</span>
                    <div className="flex gap-2 w-full mt-auto">
                      <a 
                        href={`/?table=${table._id}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex-1 text-[10px] bg-slate-200 text-slate-700 py-1.5 rounded text-center font-bold hover:bg-slate-300 transition-colors"
                      >
                        Open
                      </a>
                      <button 
                        onClick={() => {
                           navigator.clipboard.writeText(`${window.location.origin}/?table=${table._id}`);
                           alert(`Copied URL for Table ${table.tableNumber}`);
                        }}
                        className="flex-1 text-[10px] bg-slate-800 text-white py-1.5 rounded text-center font-bold hover:bg-slate-700 transition-colors"
                      >
                        Copy URL
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {tables.length === 0 && (
                <div className="text-center p-8 text-slate-500">No tables found.</div>
              )}
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end shrink-0">
              <button onClick={() => window.print()} className="bg-[#d32f2f] text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 transition-colors shadow-md">Print QRs</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
