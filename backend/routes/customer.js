import express from 'express';
import { getCustomers, updateCustomerDue, exportCustomers, sendBulkMessage } from '../controllers/customerController.js';
import { verifyToken, authorizeRoles, scopeToRestaurant } from '../middleware/authMiddleware.js';
import multer from 'multer';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/export', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, exportCustomers);
router.post('/bulk-message', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, upload.single('file'), sendBulkMessage);
router.get('/', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, getCustomers);
router.put('/:id/pay-due', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, updateCustomerDue);

export default router;
