import { Request, Response } from 'express';
import { dbUtils } from '../database/init';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

// @desc    Follow a user
// @route   POST /api/social/follow/:userId
// @access  Private
export const followUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  const followerId = req.user!.id;

  if (followerId === parseInt(userId)) {
    return res.status(400).json({
      success: false,
      error: 'Cannot follow yourself'
    });
  }

  // Check if user exists
  const user = await dbUtils.get('SELECT id FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Check if already following
  const existingFollow = await dbUtils.get(
    'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?',
    [followerId, userId]
  );

  if (existingFollow) {
    return res.status(400).json({
      success: false,
      error: 'Already following this user'
    });
  }

  // Create follow relationship
  await dbUtils.run(
    'INSERT INTO follows (follower_id, following_id) VALUES (?, ?)',
    [followerId, userId]
  );

  return res.json({
    success: true,
    message: 'Successfully followed user'
  });
});

// @desc    Unfollow a user
// @route   DELETE /api/social/follow/:userId
// @access  Private
export const unfollowUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  const followerId = req.user!.id;

  const result = await dbUtils.run(
    'DELETE FROM follows WHERE follower_id = ? AND following_id = ?',
    [followerId, userId]
  );

  if (result.changes === 0) {
    return res.status(400).json({
      success: false,
      error: 'Not following this user'
    });
  }

  return res.json({
    success: true,
    message: 'Successfully unfollowed user'
  });
});

// @desc    Get user's followers
// @route   GET /api/social/followers/:userId
// @access  Public
export const getUserFollowers = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const followers = await dbUtils.all(`
    SELECT 
      u.id,
      u.username,
      u.profile_image,
      u.bio,
      f.created_at as followed_at
    FROM follows f
    JOIN users u ON f.follower_id = u.id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);

  const totalResult = await dbUtils.get(
    'SELECT COUNT(*) as total FROM follows WHERE following_id = ?',
    [userId]
  );

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  return res.json({
    success: true,
    data: {
      followers,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
});

// @desc    Get user's following
// @route   GET /api/social/following/:userId
// @access  Public
export const getUserFollowing = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const following = await dbUtils.all(`
    SELECT 
      u.id,
      u.username,
      u.profile_image,
      u.bio,
      f.created_at as followed_at
    FROM follows f
    JOIN users u ON f.following_id = u.id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);

  const totalResult = await dbUtils.get(
    'SELECT COUNT(*) as total FROM follows WHERE follower_id = ?',
    [userId]
  );

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  return res.json({
    success: true,
    data: {
      following,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
});

// @desc    Send friend request
// @route   POST /api/social/friends/request/:userId
// @access  Private
export const sendFriendRequest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  const requesterId = req.user!.id;

  if (requesterId === parseInt(userId)) {
    return res.status(400).json({
      success: false,
      error: 'Cannot send friend request to yourself'
    });
  }

  // Check if user exists
  const user = await dbUtils.get('SELECT id FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Check if friend request already exists
  const existingRequest = await dbUtils.get(
    'SELECT id, status FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)',
    [requesterId, userId, userId, requesterId]
  );

  if (existingRequest) {
    if (existingRequest.status === 'accepted') {
      return res.status(400).json({
        success: false,
        error: 'Already friends with this user'
      });
    } else if (existingRequest.status === 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Friend request already pending'
      });
    }
  }

  // Create friend request
  await dbUtils.run(
    'INSERT INTO friends (user_id, friend_id, status) VALUES (?, ?, ?)',
    [requesterId, userId, 'pending']
  );

  return res.json({
    success: true,
    message: 'Friend request sent successfully'
  });
});

// @desc    Accept friend request
// @route   POST /api/social/friends/accept/:userId
// @access  Private
export const acceptFriendRequest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  const accepterId = req.user!.id;

  // Check if friend request exists
  const friendRequest = await dbUtils.get(
    'SELECT id FROM friends WHERE user_id = ? AND friend_id = ? AND status = ?',
    [userId, accepterId, 'pending']
  );

  if (!friendRequest) {
    return res.status(404).json({
      success: false,
      error: 'Friend request not found'
    });
  }

  // Accept the friend request
  await dbUtils.run(
    'UPDATE friends SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND friend_id = ?',
    ['accepted', userId, accepterId]
  );

  // Create reciprocal friendship
  await dbUtils.run(
    'INSERT OR IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, ?)',
    [accepterId, userId, 'accepted']
  );

  return res.json({
    success: true,
    message: 'Friend request accepted'
  });
});

// @desc    Reject friend request
// @route   DELETE /api/social/friends/reject/:userId
// @access  Private
export const rejectFriendRequest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  const rejecterId = req.user!.id;

  const result = await dbUtils.run(
    'DELETE FROM friends WHERE user_id = ? AND friend_id = ? AND status = ?',
    [userId, rejecterId, 'pending']
  );

  if (result.changes === 0) {
    return res.status(404).json({
      success: false,
      error: 'Friend request not found'
    });
  }

  return res.json({
    success: true,
    message: 'Friend request rejected'
  });
});

// @desc    Remove friend
// @route   DELETE /api/social/friends/:userId
// @access  Private
export const removeFriend = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  const removerId = req.user!.id;

  // Remove both directions of friendship
  await dbUtils.run(
    'DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)',
    [removerId, userId, userId, removerId]
  );

  return res.json({
    success: true,
    message: 'Friend removed successfully'
  });
});

// @desc    Get user's friends
// @route   GET /api/social/friends/:userId
// @access  Public
export const getUserFriends = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const friends = await dbUtils.all(`
    SELECT 
      u.id,
      u.username,
      u.profile_image,
      u.bio,
      f.created_at as friends_since
    FROM friends f
    JOIN users u ON f.friend_id = u.id
    WHERE f.user_id = ? AND f.status = ?
    ORDER BY f.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, 'accepted', limit, offset]);

  const totalResult = await dbUtils.get(
    'SELECT COUNT(*) as total FROM friends WHERE user_id = ? AND status = ?',
    [userId, 'accepted']
  );

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  return res.json({
    success: true,
    data: {
      friends,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
});

// @desc    Get pending friend requests
// @route   GET /api/social/friends/requests
// @access  Private
export const getPendingFriendRequests = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const requests = await dbUtils.all(`
    SELECT 
      u.id,
      u.username,
      u.profile_image,
      u.bio,
      f.created_at as requested_at
    FROM friends f
    JOIN users u ON f.user_id = u.id
    WHERE f.friend_id = ? AND f.status = ?
    ORDER BY f.created_at DESC
  `, [userId, 'pending']);

  return res.json({
    success: true,
    data: { requests }
  });
});

// @desc    Like a recipe
// @route   POST /api/social/like/:recipeId
// @access  Private
export const likeRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { recipeId } = req.params;
  const userId = req.user!.id;

  // Check if recipe exists
  const recipe = await dbUtils.get('SELECT id FROM recipes WHERE id = ?', [recipeId]);
  if (!recipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found'
    });
  }

  // Check if already liked
  const existingLike = await dbUtils.get(
    'SELECT id FROM recipe_likes WHERE recipe_id = ? AND user_id = ?',
    [recipeId, userId]
  );

  if (existingLike) {
    return res.status(400).json({
      success: false,
      error: 'Recipe already liked'
    });
  }

  // Add like
  await dbUtils.run(
    'INSERT INTO recipe_likes (recipe_id, user_id) VALUES (?, ?)',
    [recipeId, userId]
  );

  return res.json({
    success: true,
    message: 'Recipe liked successfully'
  });
});

// @desc    Unlike a recipe
// @route   DELETE /api/social/like/:recipeId
// @access  Private
export const unlikeRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { recipeId } = req.params;
  const userId = req.user!.id;

  const result = await dbUtils.run(
    'DELETE FROM recipe_likes WHERE recipe_id = ? AND user_id = ?',
    [recipeId, userId]
  );

  if (result.changes === 0) {
    return res.status(400).json({
      success: false,
      error: 'Recipe not liked'
    });
  }

  return res.json({
    success: true,
    message: 'Recipe unliked successfully'
  });
});

// @desc    Share a recipe
// @route   POST /api/social/share/:recipeId
// @access  Private
export const shareRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { recipeId } = req.params;
  const { platform } = req.body;
  const userId = req.user!.id;

  if (!platform) {
    return res.status(400).json({
      success: false,
      error: 'Platform is required'
    });
  }

  // Check if recipe exists
  const recipe = await dbUtils.get('SELECT id FROM recipes WHERE id = ?', [recipeId]);
  if (!recipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found'
    });
  }

  // Record share
  await dbUtils.run(
    'INSERT INTO recipe_shares (recipe_id, user_id, platform) VALUES (?, ?, ?)',
    [recipeId, userId, platform]
  );

  return res.json({
    success: true,
    message: 'Recipe shared successfully'
  });
});

// @desc    Get recipe social stats
// @route   GET /api/social/stats/:recipeId
// @access  Public
export const getRecipeSocialStats = asyncHandler(async (req: Request, res: Response) => {
  const { recipeId } = req.params;

  // Get like count
  const likeCount = await dbUtils.get(
    'SELECT COUNT(*) as count FROM recipe_likes WHERE recipe_id = ?',
    [recipeId]
  );

  // Get share count
  const shareCount = await dbUtils.get(
    'SELECT COUNT(*) as count FROM recipe_shares WHERE recipe_id = ?',
    [recipeId]
  );

  // Get comment count
  const commentCount = await dbUtils.get(
    'SELECT COUNT(*) as count FROM recipe_comments WHERE recipe_id = ?',
    [recipeId]
  );

  // Check if current user has liked (if authenticated)
  let userLiked = false;
  if (req.headers.authorization) {
    try {
      const userId = (req as AuthRequest).user?.id;
      if (userId) {
        const like = await dbUtils.get(
          'SELECT id FROM recipe_likes WHERE recipe_id = ? AND user_id = ?',
          [recipeId, userId]
        );
        userLiked = !!like;
      }
    } catch (error) {
      // Ignore auth errors for public access
    }
  }

  return res.json({
    success: true,
    data: {
      likes: likeCount.count,
      shares: shareCount.count,
      comments: commentCount.count,
      userLiked
    }
  });
});
