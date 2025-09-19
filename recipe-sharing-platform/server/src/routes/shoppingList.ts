import express from 'express';
import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { Database } from 'sqlite3';

const router = express.Router();

// Initialize database connection
const db = new Database('./data/recipes_new.db');

interface ShoppingItem {
  id: string;
  name: string;
  amount: string;
  unit: string;
  category: string;
  checked: boolean;
  recipe_id?: number;
  recipe_title?: string;
  user_id: number;
}

interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
  };
}

// Get shopping list
router.get('/', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = `
      SELECT 
        sl.id,
        sl.name,
        sl.amount,
        sl.unit,
        sl.category,
        sl.checked,
        sl.recipe_id,
        r.title as recipe_title
      FROM shopping_list sl
      LEFT JOIN recipes r ON sl.recipe_id = r.id
      WHERE sl.user_id = ?
      ORDER BY sl.category, sl.name
    `;

    db.all(query, [user_id], (err, rows: ShoppingItem[]) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }
      
      res.json(rows || []);
    });
  } catch (error) {
    console.error('Error fetching shopping list:', error);
    res.status(500).json({ error: 'Failed to fetch shopping list' });
  }
});

// Add custom item to shopping list
router.post('/', [
  body('name').notEmpty().withMessage('Item name is required'),
  body('amount').optional().isString(),
  body('unit').optional().isString(),
  body('category').optional().isString(),
], (req: AuthenticatedRequest, res: Response): void => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { name, amount, unit, category } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = `
      INSERT INTO shopping_list (user_id, name, amount, unit, category, checked, created_at)
      VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `;

    db.run(query, [user_id, name, amount || '', unit || '', category || 'Other'], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      res.json({ 
        id: this.lastID.toString(),
        message: 'Item added to shopping list successfully' 
      });
    });
  } catch (error) {
    console.error('Error adding item to shopping list:', error);
    res.status(500).json({ error: 'Failed to add item to shopping list' });
  }
});

// Add recipes to shopping list
router.post('/add-recipes', [
  body('recipeIds').isArray().withMessage('Recipe IDs must be an array'),
], (req: AuthenticatedRequest, res: Response): void => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { recipeIds } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    if (!Array.isArray(recipeIds) || recipeIds.length === 0) {
      res.status(400).json({ error: 'Recipe IDs array is required' });
      return;
    }

    // Get ingredients for all recipes
    const placeholders = recipeIds.map(() => '?').join(',');
    const query = `
      SELECT 
        i.name,
        i.amount,
        i.unit,
        r.id as recipe_id,
        r.title as recipe_title
      FROM ingredients i
      JOIN recipes r ON i.recipe_id = r.id
      WHERE r.id IN (${placeholders})
    `;

    db.all(query, recipeIds, (err, ingredients) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (!ingredients || ingredients.length === 0) {
        res.status(404).json({ error: 'No ingredients found for selected recipes' });
        return;
      }

      // Group ingredients by name and combine amounts
      const groupedIngredients = ingredients.reduce((acc: Record<string, any>, ingredient: any) => {
        const key = ingredient.name.toLowerCase();
        if (!acc[key]) {
          acc[key] = {
            name: ingredient.name,
            amount: ingredient.amount,
            unit: ingredient.unit,
            recipe_id: ingredient.recipe_id,
            recipe_title: ingredient.recipe_title
          };
        } else {
          // Combine amounts if same ingredient
          acc[key].amount += ` + ${ingredient.amount}`;
        }
        return acc;
      }, {} as Record<string, any>);

      // Insert ingredients into shopping list
      const insertQuery = `
        INSERT OR IGNORE INTO shopping_list (user_id, name, amount, unit, category, checked, recipe_id, created_at)
        VALUES (?, ?, ?, ?, 'Pantry', 0, ?, CURRENT_TIMESTAMP)
      `;

      let completed = 0;
      const total = Object.keys(groupedIngredients).length;

      Object.values(groupedIngredients).forEach((ingredient: any) => {
        db.run(insertQuery, [
          user_id,
          ingredient.name,
          ingredient.amount,
          ingredient.unit,
          ingredient.recipe_id
        ], (err) => {
          if (err) {
            console.error('Database error:', err);
          }
          
          completed++;
          if (completed === total) {
            res.json({ 
              message: `Added ${total} ingredients to shopping list successfully` 
            });
          }
        });
      });
    });
  } catch (error) {
    console.error('Error adding recipes to shopping list:', error);
    res.status(500).json({ error: 'Failed to add recipes to shopping list' });
  }
});

// Toggle item checked status
router.patch('/:id/toggle', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = `
      UPDATE shopping_list 
      SET checked = NOT checked, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `;

    db.run(query, [id, user_id], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (this.changes === 0) {
        res.status(404).json({ error: 'Shopping item not found' });
        return;
      }

      res.json({ message: 'Item status updated successfully' });
    });
  } catch (error) {
    console.error('Error toggling item status:', error);
    res.status(500).json({ error: 'Failed to toggle item status' });
  }
});

// Remove item from shopping list
router.delete('/:id', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = 'DELETE FROM shopping_list WHERE id = ? AND user_id = ?';
    
    db.run(query, [id, user_id], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (this.changes === 0) {
        res.status(404).json({ error: 'Shopping item not found' });
        return;
      }

      res.json({ message: 'Item removed from shopping list successfully' });
    });
  } catch (error) {
    console.error('Error removing item from shopping list:', error);
    res.status(500).json({ error: 'Failed to remove item from shopping list' });
  }
});

// Clear completed items
router.delete('/clear-completed', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = 'DELETE FROM shopping_list WHERE user_id = ? AND checked = 1';
    
    db.run(query, [user_id], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      res.json({ 
        message: `Cleared ${this.changes} completed items from shopping list` 
      });
    });
  } catch (error) {
    console.error('Error clearing completed items:', error);
    res.status(500).json({ error: 'Failed to clear completed items' });
  }
});

export default router;