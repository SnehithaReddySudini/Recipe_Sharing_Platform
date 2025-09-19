import express from 'express';
import { 
  sendMessage, 
  getConversations, 
  getMessages, 
  markMessagesAsRead 
} from '../controllers/messageController';
import { protect } from '../middleware/auth';

const router = express.Router();

// All routes are protected
router.use(protect);

// Message routes
router.post('/', sendMessage);
router.get('/conversations', getConversations);
router.get('/:userId', getMessages);
router.put('/read', markMessagesAsRead);

export default router;
