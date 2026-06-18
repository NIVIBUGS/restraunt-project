import express from 'express';
import { getCustomers, updateCustomerDue } from '../controllers/customerController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, authorizeRoles('admin', 'manager'), getCustomers);
router.put('/:id/pay-due', verifyToken, authorizeRoles('admin', 'manager'), updateCustomerDue);

export default router;
