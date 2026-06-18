import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Restaurant from './models/Restaurant.js';
import User from './models/User.js';
import Menu from './models/Menu.js';
import Order from './models/Order.js';
import Table from './models/Table.js';
import Customer from './models/Customer.js';

dotenv.config();

const migrateData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    let defaultRestaurant = await Restaurant.findOne({ name: 'Main Restaurant' });
    if (!defaultRestaurant) {
      defaultRestaurant = new Restaurant({
        name: 'Main Restaurant',
        address: 'Default Address',
        phone: '0000000000',
        subscriptionPlan: 'premium'
      });
      await defaultRestaurant.save();
      console.log('Created default restaurant:', defaultRestaurant._id);
    } else {
      console.log('Default restaurant already exists:', defaultRestaurant._id);
    }

    const restaurantId = defaultRestaurant._id;

    await User.updateMany({ restaurantId: { $exists: false } }, { $set: { restaurantId } });
    await Menu.updateMany({ restaurantId: { $exists: false } }, { $set: { restaurantId } });
    await Order.updateMany({ restaurantId: { $exists: false } }, { $set: { restaurantId } });
    await Table.updateMany({ restaurantId: { $exists: false } }, { $set: { restaurantId } });
    await Customer.updateMany({ restaurantId: { $exists: false } }, { $set: { restaurantId } });

    // Ensure there's a superadmin
    let superadmin = await User.findOne({ email: 'admin@quan.com' });
    if (superadmin) {
      superadmin.role = 'superadmin';
      await superadmin.save();
      console.log('Set admin@quan.com as superadmin');
    }

    const adminUser = await User.findOne({ role: 'admin' });
    if (adminUser && !defaultRestaurant.ownerId) {
      defaultRestaurant.ownerId = adminUser._id;
      await defaultRestaurant.save();
    }

    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrateData();
