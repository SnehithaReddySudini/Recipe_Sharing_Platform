import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { dbUtils } from '../database/init';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

// @desc    Get all recipes with pagination and filters
// @route   GET /api/recipes
// @access  Public
export const getRecipes = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;
  
  // Filters
  const category = req.query.category as string;
  const cuisine = req.query.cuisine as string;
  const difficulty = req.query.difficulty as string;
  const tags = req.query.tags as string;
  const search = req.query.search as string;
  const sortBy = req.query.sortBy as string || 'created_at';
  const sortOrder = req.query.sortOrder as string || 'DESC';

  // Build WHERE clause
  let whereConditions = [];
  let params = [];

  if (category) {
    whereConditions.push('r.category_id = (SELECT id FROM categories WHERE name = ?)');
    params.push(category);
  }

  if (cuisine) {
    whereConditions.push('r.cuisine = ?');
    params.push(cuisine);
  }

  if (difficulty) {
    whereConditions.push('r.difficulty = ?');
    params.push(difficulty);
  }

  if (search) {
    whereConditions.push('(r.title LIKE ? OR r.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  if (tags) {
    const tagList = tags.split(',').map(tag => tag.trim());
    whereConditions.push(`r.id IN (
      SELECT rta.recipe_id FROM recipe_tag_associations rta
      JOIN recipe_tags rt ON rta.tag_id = rt.id
      WHERE rt.name IN (${tagList.map(() => '?').join(',')})
    )`);
    params.push(...tagList);
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

  // Build ORDER BY clause
  let orderBy = 'r.created_at DESC';
  if (sortBy === 'rating') {
    orderBy = 'avg_rating DESC NULLS LAST, r.created_at DESC';
  } else if (sortBy === 'title') {
    orderBy = `r.title ${sortOrder}`;
  } else if (sortBy === 'prep_time') {
    orderBy = `r.prep_time ${sortOrder}`;
  }

  // Get recipes with author info and ratings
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
    ${whereClause}
    GROUP BY r.id
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `, [...params, limit, offset]);

  // Get total count for pagination
  const totalResult = await dbUtils.get(`
    SELECT COUNT(DISTINCT r.id) as total
    FROM recipes r
    ${whereClause}
  `, params);

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  // Keep relative URLs for Vite proxy and map column names
  recipes.forEach((recipe: any) => {
    if (recipe.image_url && recipe.image_url.startsWith('http')) {
      // Convert absolute URLs back to relative for Vite proxy
      const url = new URL(recipe.image_url);
      recipe.image_url = url.pathname;
    }
    // Map database column names to frontend property names
    recipe.prepTime = recipe.prep_time;
    recipe.cookTime = recipe.cook_time;
  });

  res.json({
    success: true,
    data: {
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

// @desc    Get single recipe by ID
// @route   GET /api/recipes/:id
// @access  Public
export const getRecipe = asyncHandler(async (req: Request, res: Response) => {
  const recipeId = req.params.id;

  // Get recipe with author info
  const recipe = await dbUtils.get(`
    SELECT 
      r.*,
      u.username as author_username,
      u.first_name as author_first_name,
      u.last_name as author_last_name,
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
    WHERE r.id = ?
    GROUP BY r.id
  `, [recipeId]);

  if (!recipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found'
    });
  }

  // Keep relative URLs for Vite proxy
  if (recipe.image_url && recipe.image_url.startsWith('http')) {
    const url = new URL(recipe.image_url);
    recipe.image_url = url.pathname;
  }

  // Get ingredients
  const ingredients = await dbUtils.all(
    'SELECT * FROM ingredients WHERE recipe_id = ? ORDER BY id',
    [recipeId]
  );

  // Get nutritional information
  const nutrition = await dbUtils.get(
    'SELECT * FROM nutrition WHERE recipe_id = ?',
    [recipeId]
  );

  // Get tags
  const tags = await dbUtils.all(`
    SELECT rt.name
    FROM recipe_tags rt
    JOIN recipe_tag_associations rta ON rt.id = rta.tag_id
    WHERE rta.recipe_id = ?
  `, [recipeId]);

  // Check if current user has rated this recipe (if authenticated)
  let userRating = null;
  let isSavedByUser = false;
  if (req.headers.authorization) {
    try {
      // This is a simplified check - in production you'd decode the JWT properly
      const userId = (req as AuthRequest).user?.id;
      if (userId) {
        const rating = await dbUtils.get(
          'SELECT rating FROM recipe_ratings WHERE recipe_id = ? AND user_id = ?',
          [recipeId, userId]
        );
        userRating = rating?.rating || null;

        // Check if recipe is saved by user
        const saved = await dbUtils.get(
          'SELECT id FROM saved_recipes WHERE recipe_id = ? AND user_id = ?',
          [recipeId, userId]
        );
        isSavedByUser = !!saved;
      }
    } catch (error) {
      // Ignore auth errors for public access
    }
  }

  return res.json({
    success: true,
    data: {
      ...recipe,
      prepTime: recipe.prep_time,
      cookTime: recipe.cook_time,
      ingredients,
      nutrition,
      tags: tags.map(tag => tag.name),
      userRating,
      isSavedByUser
    }
  });
});

// @desc    Create new recipe
// @route   POST /api/recipes
// @access  Private
export const createRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    title,
    description,
    instructions,
    prepTime,
    cookTime,
    servings,
    difficulty,
    cuisine,
    categoryId,
    ingredients,
    nutrition,
    tags
  } = req.body;

  // Parse JSON fields from FormData
  let parsedIngredients: any[] = [];
  let parsedNutrition: any = {};
  let parsedTags: string[] = [];

  try {
    if (ingredients && typeof ingredients === 'string') {
      parsedIngredients = JSON.parse(ingredients);
    } else if (Array.isArray(ingredients)) {
      parsedIngredients = ingredients;
    }

    if (nutrition && typeof nutrition === 'string') {
      parsedNutrition = JSON.parse(nutrition);
    } else if (typeof nutrition === 'object' && nutrition !== null) {
      parsedNutrition = nutrition;
    }

    if (tags && typeof tags === 'string') {
      parsedTags = JSON.parse(tags);
    } else if (Array.isArray(tags)) {
      parsedTags = tags;
    }
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON format in form data'
    });
  }

  // Validation
  if (!title || !instructions) {
    return res.status(400).json({
      success: false,
      error: 'Title and instructions are required'
    });
  }

  // Handle image upload
  let imageUrl = null;
  if (req.file) {
    imageUrl = `/uploads/${req.file.filename}`;
  }

  // Start transaction
  try {
    // Insert recipe
    const recipeResult = await dbUtils.run(`
      INSERT INTO recipes (
        title, description, instructions, prep_time, cook_time, servings,
        difficulty, cuisine, image_url, author_id, category_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title, description || null, instructions,
      prepTime || null, cookTime || null, servings || null,
      difficulty || null, cuisine || null, imageUrl,
      req.user!.id, categoryId || null
    ]);

    const recipeId = recipeResult.lastID;

    // Insert ingredients
    if (parsedIngredients && Array.isArray(parsedIngredients) && parsedIngredients.length > 0) {
      for (const ingredient of parsedIngredients) {
        if (ingredient.name && ingredient.name.trim()) {
          await dbUtils.run(`
            INSERT INTO ingredients (name, amount, unit, recipe_id)
            VALUES (?, ?, ?, ?)
          `, [ingredient.name, ingredient.amount || '', ingredient.unit || null, recipeId]);
        }
      }
    }

    // Insert nutrition information
    if (parsedNutrition && Object.keys(parsedNutrition).length > 0) {
      await dbUtils.run(`
        INSERT INTO nutrition (
          recipe_id, calories, protein, carbohydrates, fat,
          fiber, sugar, sodium, cholesterol
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        recipeId,
        parsedNutrition.calories || null,
        parsedNutrition.protein || null,
        parsedNutrition.carbohydrates || null,
        parsedNutrition.fat || null,
        parsedNutrition.fiber || null,
        parsedNutrition.sugar || null,
        parsedNutrition.sodium || null,
        parsedNutrition.cholesterol || null
      ]);
    }

    // Insert tags
    if (parsedTags && Array.isArray(parsedTags) && parsedTags.length > 0) {
      for (const tagName of parsedTags) {
        if (tagName && tagName.trim()) {
          // Insert tag if it doesn't exist
          const tagResult = await dbUtils.run(
            'INSERT OR IGNORE INTO recipe_tags (name) VALUES (?)',
            [tagName.trim()]
          );

          // Get tag ID
          const tag = await dbUtils.get(
            'SELECT id FROM recipe_tags WHERE name = ?',
            [tagName.trim()]
          );

          // Associate tag with recipe
          await dbUtils.run(
            'INSERT OR IGNORE INTO recipe_tag_associations (recipe_id, tag_id) VALUES (?, ?)',
            [recipeId, tag.id]
          );
        }
      }
    }

    // Get created recipe
    const recipe = await dbUtils.get(`
      SELECT r.*, u.username as author_username, c.name as category_name
      FROM recipes r
      LEFT JOIN users u ON r.author_id = u.id
      LEFT JOIN categories c ON r.category_id = c.id
      WHERE r.id = ?
    `, [recipeId]);

    return res.status(201).json({
      success: true,
      data: { recipe }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to create recipe'
    });
  }
});

// @desc    Update recipe
// @route   PUT /api/recipes/:id
// @access  Private
export const updateRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const recipeId = req.params.id;
  const {
    title,
    description,
    instructions,
    prepTime,
    cookTime,
    servings,
    difficulty,
    cuisine,
    categoryId,
    ingredients,
    nutrition,
    tags
  } = req.body;

  // Check if recipe exists and user owns it
  const existingRecipe = await dbUtils.get(
    'SELECT * FROM recipes WHERE id = ? AND author_id = ?',
    [recipeId, req.user!.id]
  );

  if (!existingRecipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found or you do not have permission to update it'
    });
  }

  // Handle image upload
  let imageUrl = existingRecipe.image_url;
  if (req.file) {
    imageUrl = `/uploads/${req.file.filename}`;
  }

  try {
    // Update recipe
    await dbUtils.run(`
      UPDATE recipes SET
        title = ?, description = ?, instructions = ?, prep_time = ?,
        cook_time = ?, servings = ?, difficulty = ?, cuisine = ?,
        image_url = ?, category_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      title, description, instructions, prepTime,
      cookTime, servings, difficulty, cuisine,
      imageUrl, categoryId, recipeId
    ]);

    // Update ingredients (delete old, insert new)
    await dbUtils.run('DELETE FROM ingredients WHERE recipe_id = ?', [recipeId]);
    if (ingredients && Array.isArray(ingredients)) {
      for (const ingredient of ingredients) {
        await dbUtils.run(`
          INSERT INTO ingredients (name, amount, unit, recipe_id)
          VALUES (?, ?, ?, ?)
        `, [ingredient.name, ingredient.amount, ingredient.unit || null, recipeId]);
      }
    }

    // Update nutrition
    await dbUtils.run('DELETE FROM nutrition WHERE recipe_id = ?', [recipeId]);
    if (nutrition) {
      await dbUtils.run(`
        INSERT INTO nutrition (
          recipe_id, calories, protein, carbohydrates, fat,
          fiber, sugar, sodium, cholesterol
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        recipeId,
        nutrition.calories || null,
        nutrition.protein || null,
        nutrition.carbohydrates || null,
        nutrition.fat || null,
        nutrition.fiber || null,
        nutrition.sugar || null,
        nutrition.sodium || null,
        nutrition.cholesterol || null
      ]);
    }

    // Update tags
    await dbUtils.run('DELETE FROM recipe_tag_associations WHERE recipe_id = ?', [recipeId]);
    if (tags && Array.isArray(tags)) {
      for (const tagName of tags) {
        await dbUtils.run('INSERT OR IGNORE INTO recipe_tags (name) VALUES (?)', [tagName]);
        const tag = await dbUtils.get('SELECT id FROM recipe_tags WHERE name = ?', [tagName]);
        await dbUtils.run(
          'INSERT INTO recipe_tag_associations (recipe_id, tag_id) VALUES (?, ?)',
          [recipeId, tag.id]
        );
      }
    }

    // Get updated recipe
    const recipe = await dbUtils.get(`
      SELECT r.*, u.username as author_username, c.name as category_name
      FROM recipes r
      LEFT JOIN users u ON r.author_id = u.id
      LEFT JOIN categories c ON r.category_id = c.id
      WHERE r.id = ?
    `, [recipeId]);

    return res.json({
      success: true,
      data: { recipe }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to update recipe'
    });
  }
});

// @desc    Delete recipe
// @route   DELETE /api/recipes/:id
// @access  Private
export const deleteRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const recipeId = req.params.id;

  // Check if recipe exists and user owns it
  const recipe = await dbUtils.get(
    'SELECT * FROM recipes WHERE id = ? AND author_id = ?',
    [recipeId, req.user!.id]
  );

  if (!recipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found or you do not have permission to delete it'
    });
  }

  // Delete recipe (cascading deletes will handle related data)
  await dbUtils.run('DELETE FROM recipes WHERE id = ?', [recipeId]);

  return res.json({
    success: true,
    message: 'Recipe deleted successfully'
  });
});

// @desc    Rate a recipe
// @route   POST /api/recipes/:id/rate
// @access  Private
export const rateRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const recipeId = req.params.id;
  const { rating } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({
      success: false,
      error: 'Rating must be between 1 and 5'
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

  // Insert or update rating
  await dbUtils.run(`
    INSERT INTO recipe_ratings (recipe_id, user_id, rating)
    VALUES (?, ?, ?)
    ON CONFLICT(recipe_id, user_id) DO UPDATE SET
    rating = excluded.rating, updated_at = CURRENT_TIMESTAMP
  `, [recipeId, req.user!.id, rating]);

  return res.json({
    success: true,
    message: 'Recipe rated successfully'
  });
});

// @desc    Comment on a recipe
// @route   POST /api/recipes/:id/comment
// @access  Private
export const commentOnRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const recipeId = req.params.id;
  const { content } = req.body;

  if (!content || content.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Comment content is required'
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

  // Insert comment
  const result = await dbUtils.run(`
    INSERT INTO recipe_comments (recipe_id, user_id, content)
    VALUES (?, ?, ?)
  `, [recipeId, req.user!.id, content.trim()]);

  // Get comment with user info
  const comment = await dbUtils.get(`
    SELECT rc.*, u.username, u.profile_image
    FROM recipe_comments rc
    LEFT JOIN users u ON rc.user_id = u.id
    WHERE rc.id = ?
  `, [result.lastID]);

  return res.status(201).json({
    success: true,
    data: { comment }
  });
});

// @desc    Save recipe to favorites
// @route   POST /api/recipes/:id/save
// @access  Private
export const saveRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const recipeId = req.params.id;

  // Check if recipe exists
  const recipe = await dbUtils.get('SELECT id FROM recipes WHERE id = ?', [recipeId]);
  if (!recipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found'
    });
  }

  // Check if already saved
  const existing = await dbUtils.get(
    'SELECT id FROM saved_recipes WHERE recipe_id = ? AND user_id = ?',
    [recipeId, req.user!.id]
  );

  if (existing) {
    return res.status(400).json({
      success: false,
      error: 'Recipe already saved'
    });
  }

  // Save recipe
  await dbUtils.run(
    'INSERT INTO saved_recipes (recipe_id, user_id) VALUES (?, ?)',
    [recipeId, req.user!.id]
  );

  return res.json({
    success: true,
    message: 'Recipe saved to favorites'
  });
});

// @desc    Remove recipe from favorites
// @route   DELETE /api/recipes/:id/save
// @access  Private
export const unsaveRecipe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const recipeId = req.params.id;

  // Remove from saved recipes
  const result = await dbUtils.run(
    'DELETE FROM saved_recipes WHERE recipe_id = ? AND user_id = ?',
    [recipeId, req.user!.id]
  );

  if (result.changes === 0) {
    return res.status(400).json({
      success: false,
      error: 'Recipe was not in your favorites'
    });
  }

  return res.json({
    success: true,
    message: 'Recipe removed from favorites'
  });
});

// @desc    Get user's saved recipes
// @route   GET /api/recipes/user/saved
// @access  Private
export const getUserSavedRecipes = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  const recipes = await dbUtils.all(`
    SELECT 
      r.*,
      u.username as author_username,
      u.profile_image as author_profile_image,
      c.name as category_name,
      AVG(rr.rating) as avg_rating,
      COUNT(rr.id) as rating_count,
      sr.created_at as saved_at
    FROM saved_recipes sr
    JOIN recipes r ON sr.recipe_id = r.id
    LEFT JOIN users u ON r.author_id = u.id
    LEFT JOIN categories c ON r.category_id = c.id
    LEFT JOIN recipe_ratings rr ON r.id = rr.recipe_id
    WHERE sr.user_id = ?
    GROUP BY r.id
    ORDER BY sr.created_at DESC
    LIMIT ? OFFSET ?
  `, [req.user!.id, limit, offset]);

  const totalResult = await dbUtils.get(
    'SELECT COUNT(*) as total FROM saved_recipes WHERE user_id = ?',
    [req.user!.id]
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

  res.json({
    success: true,
    data: {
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

// @desc    Get recipe comments
// @route   GET /api/recipes/:id/comments
// @access  Public
export const getRecipeComments = asyncHandler(async (req: Request, res: Response) => {
  const recipeId = req.params.id;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  // Check if recipe exists
  const recipe = await dbUtils.get('SELECT id FROM recipes WHERE id = ?', [recipeId]);
  if (!recipe) {
    return res.status(404).json({
      success: false,
      error: 'Recipe not found'
    });
  }

  const comments = await dbUtils.all(`
    SELECT 
      rc.*,
      u.username,
      u.profile_image
    FROM recipe_comments rc
    LEFT JOIN users u ON rc.user_id = u.id
    WHERE rc.recipe_id = ?
    ORDER BY rc.created_at DESC
    LIMIT ? OFFSET ?
  `, [recipeId, limit, offset]);

  const totalResult = await dbUtils.get(
    'SELECT COUNT(*) as total FROM recipe_comments WHERE recipe_id = ?',
    [recipeId]
  );

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  return res.json({
    success: true,
    data: {
      comments,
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
