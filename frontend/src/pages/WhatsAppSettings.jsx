import { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import Layout from '../components/Layout';

export default function WhatsAppSettings() {
  const [status, setStatus] = useState('LOADING');
  const [qrCode, setQrCode] = useState(null);

  const fetchStatus = async () => {
    try {
      const response = await axiosInstance.get('/whatsapp/status');
      setStatus(response.data.status);
      setQrCode(response.data.qrCode);
    } catch (error) {
      console.error('Error fetching WhatsApp status:', error);
      setStatus('ERROR');
    }
  };

  useEffect(() => {
    fetchStatus();
    // Poll every 5 seconds if not connected
    const interval = setInterval(() => {
      fetchStatus();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    try {
      setStatus('LOADING');
      await axiosInstance.post('/whatsapp/logout');
      fetchStatus();
    } catch (error) {
      alert('Error logging out');
      fetchStatus();
    }
  };

  return (
    <Layout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">WhatsApp Integration Settings</h1>
        
        <div className="bg-white p-6 rounded-lg shadow max-w-xl">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Connection Status</h2>
              <p className="text-sm text-gray-500">Link your WhatsApp to send automated eBills.</p>
            </div>
            <div>
              {status === 'CONNECTED' && <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">Connected</span>}
              {status === 'AWAITING_SCAN' && <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">Awaiting Scan</span>}
              {status === 'DISCONNECTED' && <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-bold">Disconnected</span>}
              {status === 'LOADING' && <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm font-bold">Loading...</span>}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-200 rounded bg-gray-50">
            {status === 'CONNECTED' ? (
              <div className="text-center">
                <div className="text-green-500 mb-4 flex justify-center">
                  <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <p className="font-bold text-gray-700">WhatsApp is connected and ready to send eBills.</p>
                <button onClick={handleLogout} className="mt-6 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded transition-colors">
                  Logout Device
                </button>
              </div>
            ) : status === 'AWAITING_SCAN' && qrCode ? (
              <div className="text-center">
                <p className="mb-4 text-sm font-bold text-gray-600">Scan this QR Code from your WhatsApp (Linked Devices)</p>
                <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64 border p-2 bg-white rounded shadow-sm mx-auto" />
                <p className="mt-4 text-xs text-gray-500 animate-pulse">Waiting for scan...</p>
              </div>
            ) : (
              <div className="text-center text-gray-500">
                <p>Initializing WhatsApp Client...</p>
                <p className="text-xs mt-2">Please wait a moment while the server generates a new QR code.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
