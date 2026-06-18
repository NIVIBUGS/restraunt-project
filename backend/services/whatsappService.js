import pkg from 'whatsapp-web.js';
const { Client, LocalAuth, MessageMedia } = pkg;
import qrcode from 'qrcode';
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

let client;
let qrCodeDataUrl = null;
let connectionStatus = 'DISCONNECTED';

export const initWhatsAppClient = () => {
  client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
  });

  client.on('qr', async (qr) => {
    try {
      qrCodeDataUrl = await qrcode.toDataURL(qr);
      connectionStatus = 'AWAITING_SCAN';
      console.log('WhatsApp QR Code generated. Scan from the frontend.');
    } catch (err) {
      console.error('Error generating QR code data URL', err);
    }
  });

  client.on('ready', () => {
    console.log('WhatsApp Client is ready!');
    connectionStatus = 'CONNECTED';
    qrCodeDataUrl = null;
  });

  client.on('authenticated', () => {
    console.log('WhatsApp Authenticated!');
  });

  client.on('auth_failure', msg => {
    console.error('WhatsApp Authentication failure', msg);
    connectionStatus = 'AUTH_FAILED';
  });

  client.on('disconnected', (reason) => {
    console.log('WhatsApp Client was disconnected', reason);
    connectionStatus = 'DISCONNECTED';
  });

  client.initialize().catch(err => {
    console.error('WhatsApp Initialization error', err);
  });
};

export const getWhatsAppStatus = () => {
  return { status: connectionStatus, qrCode: qrCodeDataUrl };
};

export const logoutWhatsApp = async () => {
  if (client) {
    try {
      await client.logout();
      connectionStatus = 'DISCONNECTED';
      qrCodeDataUrl = null;
      // Re-initialize to get a new QR code
      setTimeout(() => {
        client.destroy();
        initWhatsAppClient();
      }, 2000);
      return true;
    } catch (error) {
      console.error('Error logging out WhatsApp', error);
      return false;
    }
  }
  return false;
};

// Function to generate PDF using Puppeteer
const generateBillPDF = async (orderData) => {
  // A simple HTML template that looks somewhat like the professional bill
  const htmlContent = `
    <html>
      <head>
        <style>
          body { font-family: 'Courier New', Courier, monospace; margin: 0; padding: 20px; color: #000; width: 300px; }
          .header { text-align: center; margin-bottom: 20px; }
          .header h1 { margin: 0; font-size: 24px; font-weight: bold; }
          .header p { margin: 2px 0; font-size: 12px; }
          .divider { border-top: 1px dashed #000; margin: 10px 0; }
          .item { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px; }
          .item .name { flex: 1; }
          .item .qty { width: 30px; text-align: center; }
          .item .price { width: 60px; text-align: right; }
          .total { display: flex; justify-content: space-between; font-size: 14px; font-weight: bold; margin-top: 10px; }
          .footer { text-align: center; font-size: 10px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>HOTEL QUAN</h1>
          <p>123 Main Street, City Center</p>
          <p>Ph: +91 9876543210</p>
          <div class="divider"></div>
          <p style="display:flex; justify-content:space-between;">
            <span>Date: ${new Date().toLocaleDateString()}</span>
            <span>Time: ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          </p>
          <p style="display:flex; justify-content:space-between;">
            <span>Order #${orderData._id ? orderData._id.toString().slice(-6).toUpperCase() : 'NEW'}</span>
            <span>Table: ${orderData.tableNumber || 'N/A'}</span>
          </p>
          <div class="divider"></div>
        </div>
        
        <div class="items">
          <div class="item" style="font-weight:bold;">
            <span class="name">ITEM</span>
            <span class="qty">QTY</span>
            <span class="price">AMT</span>
          </div>
          <div class="divider"></div>
          ${orderData.items.map(item => `
            <div class="item">
              <span class="name">${item.name}</span>
              <span class="qty">${item.quantity}</span>
              <span class="price">${item.price * item.quantity}</span>
            </div>
          `).join('')}
        </div>
        
        <div class="divider"></div>
        <div class="item">
           <span class="name">Subtotal</span>
           <span class="price">${orderData.totalAmount}</span>
        </div>
        <div class="total">
          <span>GRAND TOTAL</span>
          <span>Rs. ${orderData.totalAmount}</span>
        </div>
        <div class="divider"></div>
        
        <div class="footer">
          <p>THANK YOU FOR DINING WITH US!</p>
          <p>PLEASE VISIT AGAIN</p>
        </div>
      </body>
    </html>
  `;

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setContent(htmlContent);
  // Calculate height based on content or use a standard receipt roll length
  const pdfBuffer = await page.pdf({ width: '340px', height: '800px', printBackground: true });
  await browser.close();
  return pdfBuffer;
};

export const sendWhatsAppBill = async (phoneNumber, orderData) => {
  if (connectionStatus !== 'CONNECTED' || !client) {
    throw new Error('WhatsApp client is not connected.');
  }

  try {
    // Format phone number to WhatsApp format (e.g., 919876543210@c.us)
    let formattedPhone = phoneNumber.replace(/\D/g, '');
    if (formattedPhone.length === 10) formattedPhone = '91' + formattedPhone;
    const chatId = `${formattedPhone}@c.us`;

    // Send a text message first
    const textMsg = `Hi ${orderData.customerName || ''},\nThank you for visiting *Hotel Quan*!\nPlease find your attached bill for Order #${orderData._id.toString().slice(-6).toUpperCase()}.\n\nTotal Amount: ₹${orderData.totalAmount}`;
    await client.sendMessage(chatId, textMsg);

    // Generate and send PDF
    const pdfBuffer = await generateBillPDF(orderData);
    
    // Save buffer to a temporary file to ensure MessageMedia loads it perfectly
    const tempFilePath = path.join(process.cwd(), `temp_bill_${orderData._id}.pdf`);
    fs.writeFileSync(tempFilePath, pdfBuffer);
    
    const media = MessageMedia.fromFilePath(tempFilePath);
    
    await client.sendMessage(chatId, media, { sendMediaAsDocument: true });
    
    // Clean up temp file
    fs.unlinkSync(tempFilePath);
    return true;
  } catch (error) {
    console.error('Error sending WhatsApp bill:', error);
    throw error;
  }
};

export const sendBulkWhatsAppMessage = async (phoneNumber, message) => {
  if (connectionStatus !== 'CONNECTED' || !client) {
    throw new Error('WhatsApp client is not connected.');
  }

  try {
    let formattedPhone = phoneNumber.replace(/\D/g, '');
    if (formattedPhone.length === 10) formattedPhone = '91' + formattedPhone;
    const chatId = `${formattedPhone}@c.us`;

    await client.sendMessage(chatId, message);
    return true;
  } catch (error) {
    console.error(`Error sending message to ${phoneNumber}:`, error);
    throw error;
  }
};

