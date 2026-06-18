import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Routes
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import tableRoutes from './routes/table.js';
import orderRoutes from './routes/order.js';
import customerRoutes from './routes/customer.js';
import whatsappRoutes from './routes/whatsapp.js';
import { initWhatsAppClient } from './services/whatsappService.js';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Pass io to routes via middleware
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/table', tableRoutes);
app.use('/api/order', orderRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/whatsapp', whatsappRoutes);

// Initialize WhatsApp
initWhatsAppClient();

// Socket.io connection
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

import User from './models/User.js';
import bcrypt from 'bcrypt';

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Create dummy admin if it doesn't exist
    try {
      const adminExists = await User.findOne({ email: 'admin@quan.com' });
      if (!adminExists) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await User.create({
          name: 'Super Admin',
          email: 'admin@quan.com',
          password: hashedPassword,
          role: 'admin',
          phone: '0000000000'
        });
        console.log('Dummy admin created: admin@quan.com / admin123');
      }
    } catch (err) {
      console.error('Error creating dummy admin:', err);
    }
  })
  .catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
