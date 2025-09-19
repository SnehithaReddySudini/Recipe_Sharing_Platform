import express from 'express';
import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { Database } from 'sqlite3';

const router = express.Router();

// Initialize database connection
const db = new Database('./data/recipes_new.db');

interface MealPlan {
  id: number;
  user_id: number;
  recipe_id: number;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  recipe_title: string;
  recipe_image?: string;
  prep_time: number;
  cook_time: number;
  servings: number;
}

interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
  };
}

// Get meal plans for a date range
router.get('/', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      res.status(400).json({ error: 'Start date and end date are required' });
      return;
    }

    const query = `
      SELECT 
        mp.id,
        mp.user_id,
        mp.recipe_id,
        mp.date,
        mp.meal_type,
        r.title as recipe_title,
        r.image_url as recipe_image,
        r.prep_time,
        r.cook_time,
        r.servings
      FROM meal_plans mp
      JOIN recipes r ON mp.recipe_id = r.id
      WHERE mp.user_id = ? 
        AND mp.date >= ? 
        AND mp.date <= ?
      ORDER BY mp.date, mp.meal_type
    `;

    db.all(query, [req.user?.id, startDate, endDate], (err, rows: MealPlan[]) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }
      
      res.json(rows || []);
    });
  } catch (error) {
    console.error('Error fetching meal plans:', error);
    res.status(500).json({ error: 'Failed to fetch meal plans' });
  }
});

// Add recipe to meal plan
router.post('/', [
  body('recipe_id').isInt().withMessage('Recipe ID must be a number'),
  body('date').isISO8601().withMessage('Date must be a valid ISO date'),
  body('meal_type').isIn(['breakfast', 'lunch', 'dinner', 'snack']).withMessage('Invalid meal type'),
], (req: AuthenticatedRequest, res: Response): void => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { recipe_id, date, meal_type } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // Check if recipe exists
    const recipeQuery = 'SELECT * FROM recipes WHERE id = ?';
    db.get(recipeQuery, [recipe_id], (err, recipe) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (!recipe) {
        res.status(404).json({ error: 'Recipe not found' });
        return;
      }

      // Check if meal plan already exists for this date and meal type
      const checkQuery = 'SELECT id FROM meal_plans WHERE user_id = ? AND date = ? AND meal_type = ?';
      db.get(checkQuery, [user_id, date, meal_type], (err, existing) => {
        if (err) {
          console.error('Database error:', err);
          res.status(500).json({ error: 'Database error' });
          return;
        }

        if (existing) {
          res.status(400).json({ error: 'Meal plan already exists for this date and meal type' });
          return;
        }

        // Insert new meal plan
        const insertQuery = `
          INSERT INTO meal_plans (user_id, recipe_id, date, meal_type, created_at)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `;

        db.run(insertQuery, [user_id, recipe_id, date, meal_type], function(err) {
          if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Database error' });
            return;
          }

          res.json({ 
            id: this.lastID,
            message: 'Meal plan added successfully' 
          });
        });
      });
    });
  } catch (error) {
    console.error('Error adding meal plan:', error);
    res.status(500).json({ error: 'Failed to add meal plan' });
  }
});

// Remove meal plan
router.delete('/:id', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = 'DELETE FROM meal_plans WHERE id = ? AND user_id = ?';
    
    db.run(query, [id, user_id], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (this.changes === 0) {
        res.status(404).json({ error: 'Meal plan not found' });
        return;
      }

      res.json({ message: 'Meal plan removed successfully' });
    });
  } catch (error) {
    console.error('Error removing meal plan:', error);
    res.status(500).json({ error: 'Failed to remove meal plan' });
  }
});

// Get meal plan statistics
router.get('/stats', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = `
      SELECT 
        COUNT(*) as total_plans,
        SUM(CASE WHEN meal_type = 'breakfast' THEN 1 ELSE 0 END) as breakfast_count,
        SUM(CASE WHEN meal_type = 'lunch' THEN 1 ELSE 0 END) as lunch_count,
        SUM(CASE WHEN meal_type = 'dinner' THEN 1 ELSE 0 END) as dinner_count,
        SUM(CASE WHEN meal_type = 'snack' THEN 1 ELSE 0 END) as snack_count
      FROM meal_plans 
      WHERE user_id = ?
    `;

    db.get(query, [user_id], (err, row: any) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      res.json({
        totalPlans: row?.total_plans || 0,
        breakfastCount: row?.breakfast_count || 0,
        lunchCount: row?.lunch_count || 0,
        dinnerCount: row?.dinner_count || 0,
        snackCount: row?.snack_count || 0
      });
    });
  } catch (error) {
    console.error('Error fetching meal plan stats:', error);
    res.status(500).json({ error: 'Failed to fetch meal plan statistics' });
  }
});

export default router;
