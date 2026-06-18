import express from 'express';
import { getTables, createTable, updateTableStatus, createBulkTables, reserveTable, cancelReservation } from '../controllers/tableController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getTables);
router.post('/', verifyToken, authorizeRoles('admin', 'manager'), createTable);
router.post('/bulk', verifyToken, authorizeRoles('admin', 'manager'), createBulkTables);
router.put('/:id/status', verifyToken, updateTableStatus);
router.put('/:id/reserve', verifyToken, reserveTable);
router.put('/:id/cancel-reservation', verifyToken, cancelReservation);

export default router;
