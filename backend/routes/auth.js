import express from 'express';
import { login, getUsers, addUser, editUser, toggleUserStatus } from '../controllers/authController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
router.get('/users', verifyToken, authorizeRoles('admin', 'manager'), getUsers);
router.post('/add-user', verifyToken, authorizeRoles('admin', 'manager'), addUser);
router.put('/users/:id', verifyToken, authorizeRoles('admin', 'manager'), editUser);
router.put('/users/:id/status', verifyToken, authorizeRoles('admin', 'manager'), toggleUserStatus);

export default router;
