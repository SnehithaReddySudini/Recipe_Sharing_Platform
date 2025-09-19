import express from 'express';
import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { Database } from 'sqlite3';

const router = express.Router();

// Initialize database connection
const db = new Database('./data/recipes_new.db');

interface UserPreferences {
  dietaryRestrictions?: string[];
  favoriteCuisines?: string[];
  skillLevel?: string;
  cookingTime?: string;
}

interface Recipe {
  id: number;
  title: string;
  description: string;
  ingredients: string;
  instructions: string;
  prep_time: number;
  cook_time: number;
  servings: number;
  difficulty: string;
  cuisine: string;
  category: string;
  dietary_tags: string;
  user_id: number;
  created_at: string;
  updated_at: string;
}

// AI Chat endpoint
router.post('/recommend', [
  body('message').notEmpty().withMessage('Message is required'),
  body('userId').optional().isInt().withMessage('User ID must be a number'),
], async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message, userId, userPreferences }: { 
      message: string; 
      userId?: number; 
      userPreferences?: UserPreferences 
    } = req.body;

    // Process the user message and generate AI response
    const aiResponse = await generateAIResponse(message, userId, userPreferences);
    
    return res.json(aiResponse);
  } catch (error) {
    console.error('Error in chat recommendation:', error);
    return res.status(500).json({ 
      error: 'Failed to process chat request',
      response: "I'm sorry, I'm having trouble processing your request right now. Please try again later."
    });
  }
});

// Generate AI response based on user message and preferences
async function generateAIResponse(
  message: string, 
  userId?: number, 
  userPreferences?: UserPreferences
): Promise<{ response: string; recipeSuggestions?: Recipe[] }> {
  
  const lowerMessage = message.toLowerCase();
  
  // Extract keywords and intent from the message
  const keywords = extractKeywords(lowerMessage);
  const intent = detectIntent(lowerMessage);
  
  // Build SQL query based on intent and keywords
  let query = buildRecipeQuery(keywords, intent, userPreferences, userId, message);
  
  // Execute query to get recipe suggestions
  const recipes = await executeRecipeQuery(query);
  
  // Generate contextual response
  const response = generateContextualResponse(message, intent, recipes, userPreferences);
  
  return {
    response,
    recipeSuggestions: recipes.slice(0, 3) // Return top 3 suggestions
  };
}

// Extract keywords from user message
function extractKeywords(message: string): string[] {
  const keywords: string[] = [];
  
  // Common ingredients
  const ingredients = [
    'chicken', 'beef', 'pork', 'fish', 'salmon', 'shrimp', 'eggs', 'milk', 'cheese',
    'tomato', 'onion', 'garlic', 'potato', 'rice', 'pasta', 'bread', 'flour', 'sugar',
    'vegetables', 'carrot', 'broccoli', 'spinach', 'mushroom', 'bell pepper'
  ];
  
  // Cuisines
  const cuisines = [
    'italian', 'chinese', 'mexican', 'indian', 'thai', 'japanese', 'french', 'mediterranean',
    'american', 'korean', 'vietnamese', 'greek', 'spanish', 'german'
  ];
  
  // Dietary restrictions
  const dietary = [
    'vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'keto', 'paleo', 'low-carb',
    'halal', 'kosher', 'nut-free', 'soy-free'
  ];
  
  // Meal types
  const meals = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert', 'appetizer'];
  
  // Cooking methods
  const methods = ['baked', 'fried', 'grilled', 'steamed', 'boiled', 'roasted', 'sautéed'];
  
  // Check for keywords in message
  [...ingredients, ...cuisines, ...dietary, ...meals, ...methods].forEach(keyword => {
    if (message.includes(keyword)) {
      keywords.push(keyword);
    }
  });
  
  return keywords;
}

// Detect user intent
function detectIntent(message: string): string {
  if (message.includes('what') || message.includes('suggest') || message.includes('recommend')) {
    return 'recommendation';
  }
  if (message.includes('how to') || message.includes('recipe for') || message.includes('make')) {
    return 'how_to';
  }
  if (message.includes('ingredient') || message.includes('with')) {
    return 'ingredient_based';
  }
  if (message.includes('quick') || message.includes('fast') || message.includes('easy')) {
    return 'quick_easy';
  }
  if (message.includes('healthy') || message.includes('low calorie') || message.includes('diet')) {
    return 'healthy';
  }
  if (message.includes('time') || message.includes('minute') || message.includes('hour')) {
    return 'time_based';
  }
  
  return 'general';
}

// Build SQL query based on keywords and intent
function buildRecipeQuery(
  keywords: string[], 
  intent: string, 
  userPreferences?: UserPreferences,
  userId?: number,
  message?: string
): string {
  
  let query = `
    SELECT * FROM recipes 
    WHERE 1=1
  `;
  
  const conditions: string[] = [];
  
  // Add dietary restrictions (using tags table)
  if (userPreferences?.dietaryRestrictions?.length) {
    const dietaryConditions = userPreferences.dietaryRestrictions.map(restriction => 
      `EXISTS (SELECT 1 FROM recipe_tag_associations rta 
               JOIN recipe_tags rt ON rta.tag_id = rt.id 
               WHERE rta.recipe_id = recipes.id AND rt.name LIKE '%${restriction}%')`
    );
    conditions.push(`(${dietaryConditions.join(' OR ')})`);
  }
  
  // Add cuisine preferences
  if (userPreferences?.favoriteCuisines?.length) {
    const cuisineConditions = userPreferences.favoriteCuisines.map(cuisine => 
      `cuisine LIKE '%${cuisine}%'`
    );
    conditions.push(`(${cuisineConditions.join(' OR ')})`);
  }
  
  // Add skill level
  if (userPreferences?.skillLevel) {
    const skillLevel = userPreferences.skillLevel.toLowerCase();
    if (skillLevel === 'beginner') {
      conditions.push("difficulty IN ('Easy', 'Beginner')");
    } else if (skillLevel === 'intermediate') {
      conditions.push("difficulty IN ('Easy', 'Medium', 'Intermediate')");
    } else if (skillLevel === 'advanced') {
      conditions.push("difficulty IN ('Medium', 'Hard', 'Advanced')");
    }
  }
  
  // Add cooking time preferences
  if (userPreferences?.cookingTime) {
    const time = userPreferences.cookingTime.toLowerCase();
    if (time.includes('quick') || time.includes('fast')) {
      conditions.push("(prep_time + cook_time) <= 30");
    } else if (time.includes('medium')) {
      conditions.push("(prep_time + cook_time) <= 60");
    }
  }
  
  // Add keyword-based conditions
  keywords.forEach(keyword => {
    conditions.push(`(
      title LIKE '%${keyword}%' OR 
      description LIKE '%${keyword}%' OR 
      cuisine LIKE '%${keyword}%' OR 
      difficulty LIKE '%${keyword}%'
    )`);
  });
  
  // Add intent-based conditions
  if (intent === 'quick_easy') {
    conditions.push("(prep_time + cook_time) <= 30 AND difficulty IN ('Easy', 'Beginner')");
  } else if (intent === 'healthy') {
    conditions.push(`EXISTS (SELECT 1 FROM recipe_tag_associations rta 
               JOIN recipe_tags rt ON rta.tag_id = rt.id 
               WHERE rta.recipe_id = recipes.id AND (rt.name LIKE '%healthy%' OR rt.name LIKE '%low-calorie%'))`);
  } else if (intent === 'time_based' && message) {
    // Extract time from message if possible
    const timeMatch = message.match(/(\d+)\s*(minute|min|hour|hr)/);
    if (timeMatch) {
      const time = parseInt(timeMatch[1]);
      const unit = timeMatch[2];
      const totalMinutes = unit.includes('hour') ? time * 60 : time;
      conditions.push(`(prep_time + cook_time) <= ${totalMinutes}`);
    }
  }
  
  if (conditions.length > 0) {
    query += ` AND ${conditions.join(' AND ')}`;
  }
  
  // Add ordering
  query += ` ORDER BY 
    CASE 
      WHEN user_id = ${userId || 0} THEN 1 
      ELSE 2 
    END,
    created_at DESC
    LIMIT 10
  `;
  
  return query;
}

// Execute recipe query
function executeRecipeQuery(query: string): Promise<Recipe[]> {
  return new Promise((resolve, reject) => {
    db.all(query, [], (err, rows: Recipe[]) => {
      if (err) {
        console.error('Database query error:', err);
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });
}

// Generate contextual response
function generateContextualResponse(
  message: string, 
  intent: string, 
  recipes: Recipe[], 
  userPreferences?: UserPreferences
): string {
  
  if (recipes.length === 0) {
    return "I couldn't find any recipes matching your criteria. Try asking for something more general, like 'quick dinner ideas' or 'vegetarian recipes'.";
  }
  
  const recipeCount = recipes.length;
  const topRecipe = recipes[0];
  
  switch (intent) {
    case 'recommendation':
      return `I found ${recipeCount} great recipe${recipeCount > 1 ? 's' : ''} for you! Here are my top suggestions based on your preferences.`;
      
    case 'how_to':
      return `Here's how to make ${topRecipe.title}! I've found ${recipeCount} recipe${recipeCount > 1 ? 's' : ''} that match what you're looking for.`;
      
    case 'ingredient_based':
      return `Perfect! I found ${recipeCount} recipe${recipeCount > 1 ? 's' : ''} using the ingredients you mentioned. Check out these delicious options!`;
      
    case 'quick_easy':
      return `Great choice! I found ${recipeCount} quick and easy recipe${recipeCount > 1 ? 's' : ''} that you can make in no time.`;
      
    case 'healthy':
      return `Here are ${recipeCount} healthy recipe${recipeCount > 1 ? 's' : ''} that fit your dietary preferences. Enjoy these nutritious options!`;
      
    case 'time_based':
      return `Perfect timing! I found ${recipeCount} recipe${recipeCount > 1 ? 's' : ''} that fit your time constraints.`;
      
    default:
      return `I found ${recipeCount} recipe${recipeCount > 1 ? 's' : ''} that might interest you! Take a look at these suggestions.`;
  }
}

// Get user preferences endpoint
router.get('/preferences/:userId', (req: Request, res: Response): void => {
  try {
    const { userId } = req.params;
    
    const query = `
      SELECT 
        dietary_restrictions,
        favorite_cuisines,
        skill_level,
        preferred_cooking_time
      FROM user_preferences 
      WHERE user_id = ?
    `;
    
    db.get(query, [userId], (err, row: any) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }
      
      if (!row) {
        res.json({
          dietaryRestrictions: [],
          favoriteCuisines: [],
          skillLevel: 'intermediate',
          cookingTime: 'medium'
        });
        return;
      }
      
      res.json({
        dietaryRestrictions: row.dietary_restrictions ? JSON.parse(row.dietary_restrictions) : [],
        favoriteCuisines: row.favorite_cuisines ? JSON.parse(row.favorite_cuisines) : [],
        skillLevel: row.skill_level || 'intermediate',
        cookingTime: row.preferred_cooking_time || 'medium'
      });
    });
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    res.status(500).json({ error: 'Failed to fetch user preferences' });
  }
});

// Update user preferences endpoint
router.post('/preferences/:userId', [
  body('dietaryRestrictions').optional().isArray(),
  body('favoriteCuisines').optional().isArray(),
  body('skillLevel').optional().isString(),
  body('cookingTime').optional().isString(),
], (req: Request, res: Response): void => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { userId } = req.params;
    const { dietaryRestrictions, favoriteCuisines, skillLevel, cookingTime } = req.body;
    
    const query = `
      INSERT OR REPLACE INTO user_preferences 
      (user_id, dietary_restrictions, favorite_cuisines, skill_level, preferred_cooking_time, updated_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `;
    
    db.run(query, [
      userId,
      JSON.stringify(dietaryRestrictions || []),
      JSON.stringify(favoriteCuisines || []),
      skillLevel || 'intermediate',
      cookingTime || 'medium'
    ], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Failed to update preferences' });
        return;
      }
      
      res.json({ message: 'Preferences updated successfully' });
    });
  } catch (error) {
    console.error('Error updating user preferences:', error);
    res.status(500).json({ error: 'Failed to update user preferences' });
  }
});

export default router;
