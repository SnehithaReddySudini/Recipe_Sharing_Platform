import express from 'express';
import { 
  getRecipes, 
  getRecipe, 
  createRecipe, 
  updateRecipe, 
  deleteRecipe,
  rateRecipe,
  commentOnRecipe,
  saveRecipe,
  unsaveRecipe,
  getUserSavedRecipes,
  getRecipeComments
} from '../controllers/recipeController';
import { protect } from '../middleware/auth';
import { uploadSingle, handleUploadError } from '../middleware/upload';

const router = express.Router();

// Public routes
router.get('/', getRecipes);
router.get('/:id', getRecipe);
router.get('/:id/comments', getRecipeComments);

// Protected routes
router.post('/', protect, uploadSingle, handleUploadError, createRecipe);
router.put('/:id', protect, uploadSingle, handleUploadError, updateRecipe);
router.delete('/:id', protect, deleteRecipe);

// Recipe interactions
router.post('/:id/rate', protect, rateRecipe);
router.post('/:id/comment', protect, commentOnRecipe);
router.post('/:id/save', protect, saveRecipe);
router.delete('/:id/save', protect, unsaveRecipe);

// User saved recipes
router.get('/user/saved', protect, getUserSavedRecipes);

export default router;
