import Table from '../models/Table.js';

export const getTables = async (req, res) => {
  try {
    const tables = await Table.find(req.restaurantFilter);
    res.json(tables);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const createTable = async (req, res) => {
  try {
    const table = new Table({ ...req.body, restaurantId: req.user.restaurantId });
    await table.save();
    res.status(201).json(table);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const createBulkTables = async (req, res) => {
  try {
    const { prefix, startNumber, count, capacity } = req.body;
    const tables = [];
    for (let i = 0; i < count; i++) {
      tables.push({
        tableNumber: `${prefix || ''}${startNumber + i}`,
        capacity: capacity || 4,
        restaurantId: req.user.restaurantId
      });
    }
    const created = await Table.insertMany(tables);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateTableStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updateData = { status };
    if (status === 'occupied') {
      updateData.occupiedAt = new Date();
    } else if (status === 'vacant') {
      updateData.occupiedAt = null;
      updateData.currentOrderId = null;
    }
    const table = await Table.findOneAndUpdate({ _id: req.params.id, ...req.restaurantFilter }, updateData, { new: true });
    if (!table) return res.status(404).json({ message: 'Table not found or unauthorized' });
    res.json(table);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const reserveTable = async (req, res) => {
  try {
    const { customerName, phone, time, date } = req.body;
    const table = await Table.findOneAndUpdate({ _id: req.params.id, ...req.restaurantFilter }, {
      status: 'reserved',
      reservationDetails: { customerName, phone, time, date }
    }, { new: true });
    
    if (!table) return res.status(404).json({ message: 'Table not found or unauthorized' });
    res.json(table);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const cancelReservation = async (req, res) => {
  try {
    const table = await Table.findOneAndUpdate({ _id: req.params.id, ...req.restaurantFilter }, {
      status: 'vacant',
      $unset: { reservationDetails: 1 }
    }, { new: true });
    
    if (!table) return res.status(404).json({ message: 'Table not found or unauthorized' });
    res.json(table);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
