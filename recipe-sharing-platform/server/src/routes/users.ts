import express from 'express';
import { getUserRecipes, getUserProfile } from '../controllers/userController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Protected routes
router.get('/:id/recipes', getUserRecipes);
router.get('/:id/profile', getUserProfile);

export default router;
