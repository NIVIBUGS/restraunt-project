import express from 'express';
import { getMenus, createMenu, updateMenu, deleteMenu } from '../controllers/menuController.js';
import { verifyToken, authorizeRoles, scopeToRestaurant } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getMenus); // Public or staff can view
router.post('/', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, createMenu);
router.put('/:id', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, updateMenu);
router.delete('/:id', verifyToken, authorizeRoles('admin', 'manager'), scopeToRestaurant, deleteMenu);

export default router;
