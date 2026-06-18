import Order from '../models/Order.js';
import Table from '../models/Table.js';
import Menu from '../models/Menu.js';
import Customer from '../models/Customer.js';
import { sendWhatsAppBill } from '../services/whatsappService.js';

export const createOrder = async (req, res) => {
  try {
    const { tableId, items, isParcel, customerDetails, isEbill, restaurantId } = req.body;
    const currentRestaurantId = req.user?.restaurantId || restaurantId;
    
    if (!currentRestaurantId) {
      return res.status(400).json({ message: 'Restaurant ID is required' });
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let finalCustomerId = null;
    let customerPhone = null;
    let customerName = null;

    if (customerDetails && customerDetails.phone) {
      customerPhone = customerDetails.phone;
      customerName = customerDetails.name || 'Walk-in Customer';
      let customer = await Customer.findOne({ phone: customerDetails.phone });
      if (!customer) {
        customer = new Customer({
          name: customerName,
          phone: customerPhone,
          address: customerDetails.address,
          locality: customerDetails.locality
        });
        await customer.save();
      }
      finalCustomerId = customer._id;
    }

    if (tableId && !isParcel) {
      const existingOrder = await Order.findOne({ tableId, status: 'active', restaurantId: currentRestaurantId });
      if (existingOrder) {
        const currentKotNumber = existingOrder.nextKotNumber || 1;
        const now = new Date();
        items.forEach(newItem => {
          existingOrder.items.push({ ...newItem, kotNumber: currentKotNumber, addedAt: now });
        });
        existingOrder.nextKotNumber = currentKotNumber + 1;
        existingOrder.totalAmount += totalAmount;
        if (finalCustomerId) {
          existingOrder.customerId = finalCustomerId;
        }
        await existingOrder.save();

        if (req.io) {
          req.io.emit('new_order', existingOrder);
        }

        if (isEbill && customerPhone) {
          sendWhatsAppBill(customerPhone, existingOrder).catch(console.error);
        }

        return res.status(200).json(existingOrder);
      }
    }

    const itemsWithKot = items.map(item => ({ ...item, kotNumber: 1, addedAt: new Date() }));
    const newOrder = new Order({ 
      tableId, 
      items: itemsWithKot, 
      totalAmount, 
      isParcel, 
      nextKotNumber: 2, 
      customerId: finalCustomerId,
      restaurantId: currentRestaurantId 
    });
    await newOrder.save();

    // Deduct stock
    for (const item of items) {
      const menuItem = await Menu.findById(item.menuItem);
      if (menuItem && menuItem.trackInventory && menuItem.currentStock > 0) {
        menuItem.currentStock -= item.quantity;
        if (menuItem.currentStock <= 0) {
          menuItem.currentStock = 0;
          menuItem.isAvailable = false;
        }
        await menuItem.save();
      }
    }

    if (tableId) {
      await Table.findByIdAndUpdate(tableId, {
        status: 'occupied',
        currentOrderId: newOrder._id,
        occupiedAt: new Date()
      });
    }

    // Emit socket event for KOT
    if (req.io) {
      req.io.emit('new_order', newOrder);
    }

    if (isEbill && customerPhone) {
      sendWhatsAppBill(customerPhone, newOrder).catch(console.error);
    }

    res.status(201).json(newOrder);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getActiveOrders = async (req, res) => {
  try {
    const orders = await Order.find({ status: 'active', ...req.restaurantFilter }).populate('tableId').populate('items.menuItem');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateOrderItemStatus = async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    const { status } = req.body;

    const order = await Order.findOneAndUpdate(
      { _id: orderId, "items._id": itemId, ...req.restaurantFilter },
      { $set: { "items.$.status": status } },
      { new: true }
    );

    if (!order) return res.status(404).json({ message: 'Order or item not found' });

    // Emit socket event for status update
    if (req.io) {
      req.io.emit('order_status_update', order);
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const checkoutOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { paymentMethod, paymentDetails, paymentStatus, subTotal, totalAmount, discountAmount, discountType, discountReason, taxAmount, taxRate, grandTotal, customerId } = req.body;

    // Customer Management handling
    let finalCustomerId = customerId;
    if (!finalCustomerId && paymentDetails?.customerPhone) {
      let customer = await Customer.findOne({ phone: paymentDetails.customerPhone });
      if (!customer) {
        customer = new Customer({
          name: paymentDetails.customerName || 'Walk-in Customer',
          phone: paymentDetails.customerPhone
        });
      }
      customer.totalSpent += (grandTotal || totalAmount);
      if (paymentStatus === 'due' || paymentStatus === 'partially_paid') {
        customer.dueAmount += (paymentDetails.dueAmount || 0);
      }
      await customer.save();
      finalCustomerId = customer._id;
    }

    const updateData = {
      status: 'completed',
      paymentMethod: paymentMethod || 'cash',
      paymentStatus: paymentStatus || 'paid',
      paymentDetails: paymentDetails || {},
      subTotal: subTotal !== undefined ? subTotal : undefined,
      totalAmount: totalAmount !== undefined ? totalAmount : undefined,
      discountAmount: discountAmount || 0,
      discountType: discountType || 'none',
      discountReason: discountReason || '',
      taxAmount: taxAmount || 0,
      taxRate: taxRate || 0,
      grandTotal: grandTotal || totalAmount,
      customerId: finalCustomerId
    };

    const order = await Order.findOneAndUpdate({ _id: orderId, ...req.restaurantFilter }, updateData, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found or unauthorized' });

    if (order.tableId) {
      await Table.findByIdAndUpdate(order.tableId, {
        status: 'vacant',
        currentOrderId: null,
        occupiedAt: null
      });
    }

    if (req.io) {
      req.io.emit('order_status_update', order);
    }

    res.json({ message: 'Checkout successful', order });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const removeItemFromOrder = async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    const order = await Order.findOne({ _id: orderId, ...req.restaurantFilter });
    if (!order) return res.status(404).json({ message: 'Order not found or unauthorized' });

    const itemIndex = order.items.findIndex(i => i._id.toString() === itemId);
    if (itemIndex > -1) {
      const removedItem = order.items[itemIndex];
      order.totalAmount -= (removedItem.price * removedItem.quantity);
      order.items.splice(itemIndex, 1);

      // Add stock back if needed
      const menuItem = await Menu.findById(removedItem.menuItem);
      if (menuItem && menuItem.trackInventory) {
        menuItem.currentStock += removedItem.quantity;
        if (menuItem.currentStock > 0 && !menuItem.isAvailable) {
          menuItem.isAvailable = true;
        }
        await menuItem.save();
      }

      await order.save();

      if (req.io) {
        req.io.emit('order_status_update', order);
      }
      return res.json(order);
    }
    return res.status(404).json({ message: 'Item not found in order' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getOrderHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { status: { $ne: 'active' }, ...req.restaurantFilter };

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('tableId', 'tableNumber')
      .populate('customerId', 'name phone');

    const total = await Order.countDocuments(filter);

    res.json({
      orders,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalOrders: total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const ordersToday = await Order.find({ 
      createdAt: { $gte: today },
      status: 'completed',
      ...req.restaurantFilter
    });

    const revenueToday = ordersToday.reduce((sum, order) => sum + (order.grandTotal || order.totalAmount), 0);

    // Hourly data for today
    const hourlyData = new Array(24).fill(0);
    ordersToday.forEach(order => {
      const hour = new Date(order.createdAt).getHours();
      hourlyData[hour] += (order.grandTotal || order.totalAmount);
    });

    const formattedHourlyData = hourlyData.map((revenue, hour) => ({
      hour: `${hour}:00`,
      revenue
    }));

    res.json({
      totalOrdersToday: ordersToday.length,
      revenueToday,
      hourlyData: formattedHourlyData
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
