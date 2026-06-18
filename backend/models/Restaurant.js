import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String },
  phone: { type: String },
  email: { type: String },
  isActive: { type: Boolean, default: true },
  subscriptionPlan: { type: String, enum: ['free', 'premium', 'enterprise'], default: 'free' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // The admin user who owns this restaurant
}, { timestamps: true });

export default mongoose.model('Restaurant', restaurantSchema);
