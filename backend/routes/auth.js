import express from 'express';
import { login, getUsers, addUser, editUser, toggleUserStatus, registerRestaurant } from '../controllers/authController.js';
import { verifyToken, authorizeRoles, scopeToRestaurant } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
router.post('/register-restaurant', verifyToken, authorizeRoles('superadmin'), registerRestaurant);
router.get('/users', verifyToken, authorizeRoles('admin', 'manager', 'superadmin'), scopeToRestaurant, getUsers);
router.post('/add-user', verifyToken, authorizeRoles('admin', 'manager', 'superadmin'), scopeToRestaurant, addUser);
router.put('/users/:id', verifyToken, authorizeRoles('admin', 'manager', 'superadmin'), scopeToRestaurant, editUser);
router.put('/users/:id/status', verifyToken, authorizeRoles('admin', 'manager', 'superadmin'), scopeToRestaurant, toggleUserStatus);

export default router;
