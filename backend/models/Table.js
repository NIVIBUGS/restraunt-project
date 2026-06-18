import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema({
  tableNumber: { type: String, required: true, unique: true },
  capacity: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['vacant', 'occupied', 'reserved'], 
    default: 'vacant' 
  },
  reservationDetails: {
    customerName: String,
    phone: String,
    time: String,
    date: String
  },
  currentOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  occupiedAt: { type: Date }
}, { timestamps: true });

export default mongoose.model('Table', tableSchema);
