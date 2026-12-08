import express from 'express';
import {
  sendChatbotMessage,
  getChatbotInsights,
} from '../controllers/chatbotController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/message', sendChatbotMessage);
router.get('/insights', getChatbotInsights);

export default router;
