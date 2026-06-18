import User from '../models/User.js';
import Restaurant from '../models/Restaurant.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

export const getUsers = async (req, res) => {
  try {
    const users = await User.find(req.restaurantFilter).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const addUser = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ 
      name, 
      email, 
      password: hashedPassword, 
      role, 
      phone,
      restaurantId: req.user.restaurantId 
    });
    await user.save();

    res.status(201).json({ message: 'User created successfully', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const registerRestaurant = async (req, res) => {
  try {
    const { restaurantName, ownerName, email, password, phone } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // 1. Create Restaurant
    const restaurant = new Restaurant({
      name: restaurantName,
      phone,
      email
    });
    await restaurant.save();

    // 2. Create Admin User
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ 
      name: ownerName, 
      email, 
      password: hashedPassword, 
      role: 'admin', 
      phone,
      restaurantId: restaurant._id
    });
    await user.save();

    // Link owner to restaurant
    restaurant.ownerId = user._id;
    await restaurant.save();

    res.status(201).json({ message: 'Restaurant and Admin created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: 'Account deactivated. Contact Admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, restaurantId: user.restaurantId }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role,
        restaurantId: user.restaurantId 
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const editUser = async (req, res) => {
  try {
    const { name, email, phone, role, password } = req.body;
    const user = await User.findOne({ _id: req.params.id, ...req.restaurantFilter });

    if (!user) {
      return res.status(404).json({ message: 'User not found or unauthorized' });
    }

    if (user.email === 'admin@quan.com') {
      return res.status(403).json({ message: 'Super Admin cannot be edited' });
    }

    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      user.email = email;
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (role) user.role = role;

    if (password && password.trim() !== '') {
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();
    res.json({ message: 'User updated successfully', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, ...req.restaurantFilter });
    if (!user) {
      return res.status(404).json({ message: 'User not found or unauthorized' });
    }

    if (user.email === 'admin@quan.com') {
      return res.status(403).json({ message: 'Super Admin cannot be deactivated' });
    }

    // Prevent admins from deactivating themselves
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({ message: `User account ${user.isActive ? 'activated' : 'deactivated'} successfully`, isActive: user.isActive });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
