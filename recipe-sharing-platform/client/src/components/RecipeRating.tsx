import React, { useState, useEffect } from 'react';
import { Star, ThumbsUp, MessageCircle, Edit3, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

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

interface RecipeRatingProps {
  recipeId: number;
  currentRating?: number;
  onRatingChange?: (rating: number) => void;
}

const RecipeRating: React.FC<RecipeRatingProps> = ({ recipeId, currentRating = 0, onRatingChange }) => {
  const { user } = useAuth();
  const [rating, setRating] = useState(currentRating);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    fetchReviews();
    fetchAverageRating();
  }, [recipeId]);

  const fetchReviews = async () => {
    try {
      const response = await fetch(`/api/recipes/${recipeId}/reviews`);
      if (response.ok) {
        const data = await response.json();
        setReviews(data);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const fetchAverageRating = async () => {
    try {
      const response = await fetch(`/api/recipes/${recipeId}/rating`);
      if (response.ok) {
        const data = await response.json();
        setAverageRating(data.averageRating || 0);
        setTotalReviews(data.totalReviews || 0);
      }
    } catch (error) {
      console.error('Error fetching rating:', error);
    }
  };

  const handleRatingSubmit = async (ratingValue: number) => {
    if (!user) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/recipes/${recipeId}/rating`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rating: ratingValue }),
      });

      if (response.ok) {
        setRating(ratingValue);
        onRatingChange?.(ratingValue);
        fetchAverageRating();
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReviewSubmit = async () => {
    if (!user || !newComment.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/recipes/${recipeId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          comment: newComment.trim(),
          rating: rating || 5 
        }),
      });

      if (response.ok) {
        setNewComment('');
        setShowReviewForm(false);
        fetchReviews();
        fetchAverageRating();
      }
    } catch (error) {
      console.error('Error submitting review:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!user) return;

    try {
      const response = await fetch(`/api/recipes/${recipeId}/reviews/${reviewId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchReviews();
        fetchAverageRating();
      }
    } catch (error) {
      console.error('Error deleting review:', error);
    }
  };

  const renderStars = (ratingValue: number, interactive = false) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={20}
            className={`cursor-pointer transition-colors ${
              star <= (interactive ? hoverRating || rating : ratingValue)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
            onMouseEnter={() => interactive && setHoverRating(star)}
            onMouseLeave={() => interactive && setHoverRating(0)}
            onClick={() => interactive && handleRatingSubmit(star)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-gray-800">Reviews & Ratings</h3>
        <div className="flex items-center gap-2">
          {renderStars(Math.round(averageRating))}
          <span className="text-sm text-gray-600">
            ({averageRating.toFixed(1)}) • {totalReviews} review{totalReviews !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Rating Section */}
      {user && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-800 mb-3">Rate this recipe:</h4>
          <div className="flex items-center gap-4">
            {renderStars(rating, true)}
            <span className="text-sm text-gray-600">
              {rating > 0 ? `${rating} star${rating !== 1 ? 's' : ''}` : 'Click to rate'}
            </span>
          </div>
        </div>
      )}

      {/* Review Form */}
      {user && (
        <div className="mb-6">
          {!showReviewForm ? (
            <button
              onClick={() => setShowReviewForm(true)}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
            >
              <MessageCircle size={16} />
              Write a review
            </button>
          ) : (
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-800 mb-3">Write a review:</h4>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your thoughts about this recipe..."
                className="w-full p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Rating:</span>
                  {renderStars(rating, true)}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowReviewForm(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReviewSubmit}
                    disabled={isLoading || !newComment.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
                  >
                    {isLoading ? 'Posting...' : 'Post Review'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review!</p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-200 pb-4 last:border-b-0">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-medium text-sm">
                      {review.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">{review.username}</div>
                    <div className="flex items-center gap-2">
                      {renderStars(review.rating)}
                      <span className="text-xs text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                {user && user.id === review.user_id && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDeleteReview(review.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-gray-700 ml-11">{review.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecipeRating;
