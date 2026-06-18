import express from 'express';
import { createOrder, getActiveOrders, updateOrderItemStatus, checkoutOrder, removeItemFromOrder, getOrderHistory, getDashboardStats } from '../controllers/orderController.js';
import { verifyToken, authorizeRoles, scopeToRestaurant } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', createOrder);
router.get('/active', verifyToken, scopeToRestaurant, getActiveOrders);
router.get('/history', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, getOrderHistory);
router.get('/dashboard-stats', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, getDashboardStats);
router.put('/:orderId/item/:itemId/status', verifyToken, authorizeRoles('admin', 'manager', 'kitchen', 'staff'), scopeToRestaurant, updateOrderItemStatus);
router.put('/:orderId/checkout', verifyToken, authorizeRoles('admin', 'manager', 'staff'), scopeToRestaurant, checkoutOrder);
router.delete('/:orderId/item/:itemId', verifyToken, authorizeRoles('admin', 'manager', 'staff'), scopeToRestaurant, removeItemFromOrder);

export default router;
