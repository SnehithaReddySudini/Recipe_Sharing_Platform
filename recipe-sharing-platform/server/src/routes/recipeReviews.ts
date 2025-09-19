import express from 'express';
import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { Database } from 'sqlite3';

const router = express.Router();

// Initialize database connection
const db = new Database('./data/recipes_new.db');

interface Review {
  id: number;
  user_id: number;
  recipe_id: number;
  rating: number;
  comment: string;
  username: string;
  created_at: string;
  updated_at: string;
}

interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
  };
}

// Get recipe reviews
router.get('/:recipeId/reviews', (req: Request, res: Response): void => {
  try {
    const { recipeId } = req.params;

    const query = `
      SELECT 
        r.id,
        r.user_id,
        r.recipe_id,
        r.rating,
        r.comment,
        u.username,
        r.created_at,
        r.updated_at
      FROM recipe_reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.recipe_id = ?
      ORDER BY r.created_at DESC
    `;

    db.all(query, [recipeId], (err, rows: Review[]) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }
      
      res.json(rows || []);
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Add review
router.post('/:recipeId/reviews', [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').notEmpty().withMessage('Comment is required'),
], (req: AuthenticatedRequest, res: Response): void => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { recipeId } = req.params;
    const { rating, comment } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // Check if user already reviewed this recipe
    const checkQuery = 'SELECT id FROM recipe_reviews WHERE user_id = ? AND recipe_id = ?';
    db.get(checkQuery, [user_id, recipeId], (err, existing) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (existing) {
        res.status(400).json({ error: 'You have already reviewed this recipe' });
        return;
      }

      // Insert new review
      const insertQuery = `
        INSERT INTO recipe_reviews (user_id, recipe_id, rating, comment, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;

      db.run(insertQuery, [user_id, recipeId, rating, comment], function(err) {
        if (err) {
          console.error('Database error:', err);
          res.status(500).json({ error: 'Database error' });
          return;
        }

        res.json({ 
          id: this.lastID,
          message: 'Review added successfully' 
        });
      });
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({ error: 'Failed to add review' });
  }
});

// Delete review
router.delete('/:recipeId/reviews/:reviewId', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { recipeId, reviewId } = req.params;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const query = 'DELETE FROM recipe_reviews WHERE id = ? AND user_id = ? AND recipe_id = ?';
    
    db.run(query, [reviewId, user_id, recipeId], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (this.changes === 0) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }

      res.json({ message: 'Review deleted successfully' });
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// Get recipe rating
router.get('/:recipeId/rating', (req: Request, res: Response): void => {
  try {
    const { recipeId } = req.params;

    const query = `
      SELECT 
        AVG(rating) as averageRating,
        COUNT(*) as totalReviews
      FROM recipe_reviews 
      WHERE recipe_id = ?
    `;

    db.get(query, [recipeId], (err, row: any) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      res.json({
        averageRating: row?.averageRating || 0,
        totalReviews: row?.totalReviews || 0
      });
    });
  } catch (error) {
    console.error('Error fetching rating:', error);
    res.status(500).json({ error: 'Failed to fetch rating' });
  }
});

// Add/Update rating
router.post('/:recipeId/rating', [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
], (req: AuthenticatedRequest, res: Response): void => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { recipeId } = req.params;
    const { rating } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // Check if user already rated this recipe
    const checkQuery = 'SELECT id FROM recipe_ratings WHERE user_id = ? AND recipe_id = ?';
    db.get(checkQuery, [user_id, recipeId], (err, existing) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (existing) {
        // Update existing rating
        const updateQuery = `
          UPDATE recipe_ratings 
          SET rating = ?, updated_at = CURRENT_TIMESTAMP
          WHERE user_id = ? AND recipe_id = ?
        `;

        db.run(updateQuery, [rating, user_id, recipeId], function(err) {
          if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Database error' });
            return;
          }

          res.json({ message: 'Rating updated successfully' });
        });
      } else {
        // Insert new rating
        const insertQuery = `
          INSERT INTO recipe_ratings (user_id, recipe_id, rating, created_at, updated_at)
          VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `;

        db.run(insertQuery, [user_id, recipeId, rating], function(err) {
          if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Database error' });
            return;
          }

          res.json({ 
            id: this.lastID,
            message: 'Rating added successfully' 
          });
        });
      }
    });
  } catch (error) {
    console.error('Error adding rating:', error);
    res.status(500).json({ error: 'Failed to add rating' });
  }
});

export default router;