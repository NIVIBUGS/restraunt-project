import Customer from '../models/Customer.js';

export const getCustomers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const query = { ...req.restaurantFilter };
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const customers = await Customer.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Customer.countDocuments(query);

    res.json({
      customers,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateCustomerDue = async (req, res) => {
  try {
    const { id } = req.params;
    const { amountPaid } = req.body;

    const customer = await Customer.findOne({ _id: id, ...req.restaurantFilter });
    if (!customer) return res.status(404).json({ message: 'Customer not found or unauthorized' });

    customer.dueAmount = Math.max(0, customer.dueAmount - amountPaid);
    await customer.save();

    res.json({ message: 'Due amount updated', customer });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

import xlsx from 'xlsx';
import { sendBulkWhatsAppMessage } from '../services/whatsappService.js';

export const exportCustomers = async (req, res) => {
  try {
    const customers = await Customer.find(req.restaurantFilter).sort({ createdAt: -1 });

    const data = customers.map(c => ({
      Name: c.name,
      Phone: c.phone,
      'Total Spent': c.totalSpent,
      'Due Amount': c.dueAmount,
      'Joined Date': new Date(c.createdAt).toLocaleDateString()
    }));

    const worksheet = xlsx.utils.json_to_sheet(data);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Customers');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="customers.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: 'Error exporting customers', error: error.message });
  }
};

export const sendBulkMessage = async (req, res) => {
  try {
    const { messageTemplate } = req.body;

    if (!req.file || !messageTemplate) {
      return res.status(400).json({ message: 'File and message template are required' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    if (!data.length) {
      return res.status(400).json({ message: 'The uploaded Excel sheet is empty' });
    }

    const results = { successful: 0, failed: 0, errors: [] };

    for (const row of data) {
      // Find the phone column by checking common names
      let phone = row['Phone'] || row['phone'] || row['Mobile'] || row['mobile'];
      if (!phone) {
        // Fallback to the first column if no column named "Phone" exists
        const keys = Object.keys(row);
        phone = row[keys[0]];
      }

      if (!phone) continue;

      let msg = messageTemplate;
      // Simple template replacement
      if (row['Name']) msg = msg.replace(/{name}/gi, row['Name']);
      if (row['Due Amount']) msg = msg.replace(/{due}/gi, row['Due Amount']);

      try {
        await sendBulkWhatsAppMessage(phone.toString(), msg);
        results.successful++;
        // Wait 2 seconds before sending next to avoid spam filters
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (err) {
        results.failed++;
        results.errors.push({ phone, error: err.message });
      }
    }

    res.json({ message: 'Bulk message process completed', results });
  } catch (error) {
    res.status(500).json({ message: 'Error sending bulk messages', error: error.message });
  }
};
