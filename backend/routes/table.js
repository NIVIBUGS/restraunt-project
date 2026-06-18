import express from 'express';
import { getTables, createTable, updateTableStatus, createBulkTables, reserveTable, cancelReservation } from '../controllers/tableController.js';
import { verifyToken, authorizeRoles, scopeToRestaurant } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, scopeToRestaurant, getTables);
router.post('/', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, createTable);
router.post('/bulk', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, createBulkTables);
router.put('/:id/status', verifyToken, scopeToRestaurant, updateTableStatus);
router.put('/:id/reserve', verifyToken, scopeToRestaurant, reserveTable);
router.put('/:id/cancel-reservation', verifyToken, scopeToRestaurant, cancelReservation);

export default router;
