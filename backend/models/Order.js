import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Menu', required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'baking', 'ready', 'served'],
    default: 'pending'
  },
  notes: { type: String, default: '' },
  kotNumber: { type: Number, default: 1 },
  addedAt: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  tableId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Table',
    required: function () { return !this.isParcel; }
  },
  items: [orderItemSchema],
  nextKotNumber: { type: Number, default: 2 },
  totalAmount: { type: Number, required: true, default: 0 },
  subTotal: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  discountType: { type: String, default: 'none' },
  discountReason: { type: String, default: '' },
  taxAmount: { type: Number, default: 0 },
  taxRate: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  isParcel: { type: Boolean, default: false },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'due', 'partially_paid'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'due', 'other', 'part', 'none'],
    default: 'none'
  },
  paymentDetails: {
    cashAmount: { type: Number, default: 0 },
    cardAmount: { type: Number, default: 0 },
    otherAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' }
  },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true }
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
