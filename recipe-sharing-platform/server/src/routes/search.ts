import express from 'express';
import { Request, Response } from 'express';
import { Database } from 'sqlite3';

const router = express.Router();

// Initialize database connection
const db = new Database('./data/recipes_new.db');

interface Recipe {
  id: number;
  title: string;
  description: string;
  prep_time: number;
  cook_time: number;
  servings: number;
  difficulty: string;
  cuisine: string;
  image_url: string;
  author_id: number;
  created_at: string;
  average_rating?: number;
  total_reviews?: number;
}

// Advanced search endpoint
router.get('/search', (req: Request, res: Response): void => {
  try {
    const { 
      q: searchQuery, 
      cuisine, 
      difficulty, 
      cookingTime, 
      dietary, 
      minRating 
    } = req.query;

    let query = `
      SELECT 
        r.*,
        AVG(rr.rating) as average_rating,
        COUNT(rr.id) as total_reviews
      FROM recipes r
      LEFT JOIN recipe_reviews rr ON r.id = rr.recipe_id
      WHERE 1=1
    `;

    const conditions: string[] = [];
    const params: any[] = [];

    // Text search
    if (searchQuery) {
      conditions.push(`(r.title LIKE ? OR r.description LIKE ?)`);
      params.push(`%${searchQuery}%`, `%${searchQuery}%`);
    }

    // Cuisine filter
    if (cuisine) {
      const cuisineStr = Array.isArray(cuisine) ? cuisine.join(',') : String(cuisine);
      const cuisines = cuisineStr.split(',');
      const cuisineConditions = cuisines.map(() => 'r.cuisine LIKE ?');
      conditions.push(`(${cuisineConditions.join(' OR ')})`);
      cuisines.forEach((c: string) => params.push(`%${c}%`));
    }

    // Difficulty filter
    if (difficulty) {
      const difficultyStr = Array.isArray(difficulty) ? difficulty.join(',') : String(difficulty);
      const difficulties = difficultyStr.split(',');
      const difficultyConditions = difficulties.map(() => 'r.difficulty = ?');
      conditions.push(`(${difficultyConditions.join(' OR ')})`);
      difficulties.forEach((d: string) => params.push(d));
    }

    // Cooking time filter
    if (cookingTime) {
      const timeStr = Array.isArray(cookingTime) ? cookingTime.join(',') : String(cookingTime);
      const times = timeStr.split(',');
      const timeConditions: string[] = [];
      
      times.forEach((time: string) => {
        if (time.includes('Quick')) {
          timeConditions.push('(r.prep_time + r.cook_time) <= 30');
        } else if (time.includes('Medium')) {
          timeConditions.push('(r.prep_time + r.cook_time) <= 60');
        } else if (time.includes('Long')) {
          timeConditions.push('(r.prep_time + r.cook_time) > 60');
        }
      });
      
      if (timeConditions.length > 0) {
        conditions.push(`(${timeConditions.join(' OR ')})`);
      }
    }

    // Dietary restrictions filter
    if (dietary) {
      const dietaryStr = Array.isArray(dietary) ? dietary.join(',') : String(dietary);
      const dietaryRestrictions = dietaryStr.split(',');
      const dietaryConditions = dietaryRestrictions.map(() => 
        `EXISTS (SELECT 1 FROM recipe_tag_associations rta 
                 JOIN recipe_tags rt ON rta.tag_id = rt.id 
                 WHERE rta.recipe_id = r.id AND rt.name LIKE ?)`
      );
      conditions.push(`(${dietaryConditions.join(' OR ')})`);
      dietaryRestrictions.forEach((d: string) => params.push(`%${d}%`));
    }

    // Minimum rating filter
    if (minRating) {
      conditions.push(`AVG(rr.rating) >= ?`);
      params.push(parseFloat(minRating as string));
    }

    // Add conditions to query
    if (conditions.length > 0) {
      query += ` AND ${conditions.join(' AND ')}`;
    }

    // Add GROUP BY and ORDER BY
    query += `
      GROUP BY r.id
      ORDER BY 
        CASE WHEN ? IS NOT NULL THEN 
          CASE WHEN r.title LIKE ? THEN 1 ELSE 2 END 
        ELSE 3 END,
        r.created_at DESC
      LIMIT 50
    `;

    // Add search query for ordering
    params.push(searchQuery, `%${searchQuery}%`);

    db.all(query, params, (err, rows: Recipe[]) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      // Format the results
      const recipes = rows.map(recipe => ({
        ...recipe,
        average_rating: recipe.average_rating ? parseFloat(recipe.average_rating.toFixed(1)) : 0,
        total_reviews: recipe.total_reviews || 0
      }));

      res.json(recipes);
    });
  } catch (error) {
    console.error('Error searching recipes:', error);
    res.status(500).json({ error: 'Failed to search recipes' });
  }
});

// Get search suggestions
router.get('/suggestions', (req: Request, res: Response): void => {
  try {
    const { q } = req.query;

    if (!q || (q as string).length < 2) {
      res.json([]);
      return;
    }

    const query = `
      SELECT DISTINCT title
      FROM recipes
      WHERE title LIKE ?
      ORDER BY title
      LIMIT 10
    `;

    db.all(query, [`%${q}%`], (err, rows: any[]) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      const suggestions = rows.map(row => row.title);
      res.json(suggestions);
    });
  } catch (error) {
    console.error('Error fetching suggestions:', error);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// Get filter options
router.get('/filters', (req: Request, res: Response): void => {
  try {
    const cuisinesQuery = 'SELECT DISTINCT cuisine FROM recipes WHERE cuisine IS NOT NULL ORDER BY cuisine';
    const difficultiesQuery = 'SELECT DISTINCT difficulty FROM recipes WHERE difficulty IS NOT NULL ORDER BY difficulty';

    db.all(cuisinesQuery, [], (err, cuisines) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      db.all(difficultiesQuery, [], (err, difficulties) => {
        if (err) {
          console.error('Database error:', err);
          res.status(500).json({ error: 'Database error' });
          return;
        }

        res.json({
          cuisines: cuisines.map((c: any) => c.cuisine),
          difficulties: difficulties.map((d: any) => d.difficulty),
          dietaryRestrictions: [
            'Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo',
            'Low-Carb', 'Halal', 'Kosher', 'Nut-Free', 'Sugar-Free'
          ]
        });
      });
    });
  } catch (error) {
    console.error('Error fetching filter options:', error);
    res.status(500).json({ error: 'Failed to fetch filter options' });
  }
});

export default router;