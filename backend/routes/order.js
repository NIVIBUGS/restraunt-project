import express from 'express';
import { createOrder, getActiveOrders, updateOrderItemStatus, checkoutOrder, removeItemFromOrder, getOrderHistory, getDashboardStats } from '../controllers/orderController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', verifyToken, createOrder);
router.get('/active', verifyToken, getActiveOrders);
router.get('/history', verifyToken, authorizeRoles('admin', 'manager'), getOrderHistory);
router.get('/dashboard-stats', verifyToken, authorizeRoles('admin', 'manager'), getDashboardStats);
router.put('/:orderId/item/:itemId/status', verifyToken, authorizeRoles('admin', 'manager', 'kitchen', 'staff'), updateOrderItemStatus);
router.put('/:orderId/checkout', verifyToken, authorizeRoles('admin', 'manager', 'staff'), checkoutOrder);
router.delete('/:orderId/item/:itemId', verifyToken, authorizeRoles('admin', 'manager', 'staff'), removeItemFromOrder);

export default router;
