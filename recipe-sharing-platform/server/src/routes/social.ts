import express from 'express';
import { 
  followUser,
  unfollowUser,
  getUserFollowers,
  getUserFollowing,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  removeFriend,
  getUserFriends,
  getPendingFriendRequests,
  likeRecipe,
  unlikeRecipe,
  shareRecipe,
  getRecipeSocialStats
} from '../controllers/socialController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Follow/Unfollow routes
router.post('/follow/:userId', protect, followUser);
router.delete('/follow/:userId', protect, unfollowUser);
router.get('/followers/:userId', getUserFollowers);
router.get('/following/:userId', getUserFollowing);

// Friends routes
router.post('/friends/request/:userId', protect, sendFriendRequest);
router.post('/friends/accept/:userId', protect, acceptFriendRequest);
router.delete('/friends/reject/:userId', protect, rejectFriendRequest);
router.delete('/friends/:userId', protect, removeFriend);
router.get('/friends/:userId', getUserFriends);
router.get('/friends/requests', protect, getPendingFriendRequests);

// Recipe social interactions
router.post('/like/:recipeId', protect, likeRecipe);
router.delete('/like/:recipeId', protect, unlikeRecipe);
router.post('/share/:recipeId', protect, shareRecipe);
router.get('/stats/:recipeId', getRecipeSocialStats);

export default router;
