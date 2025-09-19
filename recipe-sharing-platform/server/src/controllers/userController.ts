import { Request, Response } from 'express';
import { dbUtils } from '../database/init';
import { asyncHandler } from '../middleware/errorHandler';

// @desc    Get user's recipes
// @route   GET /api/users/:id/recipes
// @access  Public
export const getUserRecipes = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.params.id;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  // Check if user exists
  const user = await dbUtils.get('SELECT id, username FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  const recipes = await dbUtils.all(`
    SELECT 
      r.*,
      u.username as author_username,
      u.profile_image as author_profile_image,
      c.name as category_name,
      AVG(rr.rating) as avg_rating,
      COUNT(rr.id) as rating_count,
      COUNT(DISTINCT rc.id) as comment_count
    FROM recipes r
    LEFT JOIN users u ON r.author_id = u.id
    LEFT JOIN categories c ON r.category_id = c.id
    LEFT JOIN recipe_ratings rr ON r.id = rr.recipe_id
    LEFT JOIN recipe_comments rc ON r.id = rc.recipe_id
    WHERE r.author_id = ?
    GROUP BY r.id
    ORDER BY r.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);

  const totalResult = await dbUtils.get(
    'SELECT COUNT(*) as total FROM recipes WHERE author_id = ?',
    [userId]
  );

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  // Keep relative URLs for Vite proxy and map column names
  recipes.forEach((recipe: any) => {
    if (recipe.image_url && recipe.image_url.startsWith('http')) {
      const url = new URL(recipe.image_url);
      recipe.image_url = url.pathname;
    }
    // Map database column names to frontend property names
    recipe.prepTime = recipe.prep_time;
    recipe.cookTime = recipe.cook_time;
  });

  return res.json({
    success: true,
    data: {
      user,
      recipes,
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

// @desc    Get user profile
// @route   GET /api/users/:id/profile
// @access  Public
export const getUserProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.params.id;

  const user = await dbUtils.get(`
    SELECT 
      id, username, first_name, last_name, bio, profile_image, created_at
    FROM users 
    WHERE id = ?
  `, [userId]);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Get user stats
  const stats = await dbUtils.get(`
    SELECT 
      COUNT(DISTINCT r.id) as recipe_count,
      COUNT(DISTINCT sr.recipe_id) as saved_recipes_count,
      AVG(rr.rating) as average_rating,
      COUNT(DISTINCT rr.id) as total_ratings_received
    FROM users u
    LEFT JOIN recipes r ON u.id = r.author_id
    LEFT JOIN saved_recipes sr ON u.id = sr.user_id
    LEFT JOIN recipe_ratings rr ON r.id = rr.recipe_id
    WHERE u.id = ?
  `, [userId]);

  return res.json({
    success: true,
    data: {
      user,
      stats
    }
  });
});
