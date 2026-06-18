import express from 'express';
import { getMenus, createMenu, updateMenu, deleteMenu } from '../controllers/menuController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getMenus); // Public or staff can view
router.post('/', verifyToken, authorizeRoles('admin', 'manager'), createMenu);
router.put('/:id', verifyToken, authorizeRoles('admin', 'manager'), updateMenu);
router.delete('/:id', verifyToken, authorizeRoles('admin', 'manager'), deleteMenu);

export default router;
