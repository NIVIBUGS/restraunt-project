import mongoose from 'mongoose';

const menuSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  image: { type: String },
  videoUrl: { type: String }, // For videographic menus
  itemCode: { type: String }, // For numeric/shortcode searching (e.g., "72")
  isAvailable: { type: Boolean, default: true },
  prepTimeMinutes: { type: Number },
  trackInventory: { type: Boolean, default: false },
  currentStock: { type: Number, default: 0 },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true }
}, { timestamps: true });

export default mongoose.model('Menu', menuSchema);
