import express from 'express';
import { getWhatsAppStatus, logoutWhatsApp } from '../services/whatsappService.js';

const router = express.Router();

router.get('/status', (req, res) => {
  const status = getWhatsAppStatus();
  res.json(status);
});

router.post('/logout', async (req, res) => {
  const success = await logoutWhatsApp();
  if (success) {
    res.json({ message: 'Logged out successfully' });
  } else {
    res.status(500).json({ message: 'Failed to logout or not connected' });
  }
});

export default router;
