import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Clock, Users, Star, Heart, Share2, Edit, Trash2 } from 'lucide-react';
import { recipeApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { RecipeComment } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import SocialActions from '../components/SocialActions';
import Messaging from '../components/Messaging';

const RecipeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [rating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [showMessaging, setShowMessaging] = useState(false);

  const { data, isLoading, error } = useQuery(
    ['recipe', id],
    () => recipeApi.getRecipe(Number(id)),
    {
      enabled: !!id,
    }
  );

  // Fetch comments
  const { data: commentsData, isLoading: commentsLoading } = useQuery(
    ['recipe-comments', id],
    () => recipeApi.getRecipeComments(Number(id)),
    {
      enabled: !!id,
    }
  );

  const deleteRecipeMutation = useMutation(recipeApi.deleteRecipe, {
    onSuccess: () => {
      queryClient.invalidateQueries(['recipes']);
      navigate('/');
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to delete recipe');
    },
  });

  const saveRecipeMutation = useMutation(recipeApi.saveRecipe, {
    onSuccess: () => {
      setIsSaved(true);
      queryClient.invalidateQueries(['recipe', id]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to save recipe');
    },
  });

  const unsaveRecipeMutation = useMutation(recipeApi.unsaveRecipe, {
    onSuccess: () => {
      setIsSaved(false);
      queryClient.invalidateQueries(['recipe', id]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to unsave recipe');
    },
  });

  const commentMutation = useMutation(
    ({ id, content }: { id: number; content: string }) => 
      recipeApi.commentOnRecipe(id, content),
    {
      onSuccess: () => {
        setComment('');
        queryClient.invalidateQueries(['recipe-comments', id]);
        queryClient.invalidateQueries(['recipe', id]);
      },
      onError: (error: any) => {
        alert(error.response?.data?.error || 'Failed to post comment');
      },
    }
  );

  const handleDeleteRecipe = () => {
    if (id && window.confirm('Are you sure you want to delete this recipe? This action cannot be undone.')) {
      deleteRecipeMutation.mutate(Number(id));
    }
  };

  const handleSaveRecipe = () => {
    if (id) {
      if (isSaved) {
        unsaveRecipeMutation.mutate(Number(id));
      } else {
        saveRecipeMutation.mutate(Number(id));
      }
    }
  };

  const handlePostComment = () => {
    if (comment.trim() && id) {
      commentMutation.mutate({ id: Number(id), content: comment.trim() });
    }
  };

  const recipe = data?.data;

  // Update isSaved state when recipe data changes
  useEffect(() => {
    if (recipe?.isSavedByUser !== undefined) {
      setIsSaved(recipe.isSavedByUser);
    }
  }, [recipe?.isSavedByUser]);

  // Update comments when data changes
  useEffect(() => {
    if (commentsData?.data?.comments) {
      setComments(commentsData.data.comments);
    }
  }, [commentsData]);


  if (isLoading) {
    return <LoadingSpinner className="min-h-screen" />;
  }

  if (error || !recipe) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Recipe not found</h2>
          <p className="text-gray-600 mb-4">The recipe you're looking for doesn't exist.</p>
          <Link to="/" className="btn-primary">
            Browse Recipes
          </Link>
        </div>
      </div>
    );
  }

  const formatTime = (minutes?: number) => {
    if (!minutes) return 'N/A';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const renderStars = (rating: number, interactive = false) => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-5 h-5 ${
              star <= rating 
                ? 'text-yellow-400 fill-current' 
                : 'text-gray-300'
            } ${interactive ? 'cursor-pointer hover:text-yellow-400' : ''}`}
          />
        ))}
      </div>
    );
  };

  const isOwner = user?.id === recipe.authorId;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Recipe Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
          <div className="aspect-w-16 aspect-h-9">
            {recipe.image_url ? (
              <img
                src={recipe.image_url}
                alt={recipe.title}
                className="w-full h-96 object-cover"
              />
            ) : (
              <div className="w-full h-96 bg-gray-200 flex items-center justify-center">
                <span className="text-gray-400 text-6xl">🍽️</span>
              </div>
            )}
          </div>
          
          <div className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {recipe.title}
                </h1>
                {recipe.description && (
                  <p className="text-lg text-gray-600 mb-4">
                    {recipe.description}
                  </p>
                )}
              </div>
              
              {isAuthenticated && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleSaveRecipe}
                    disabled={saveRecipeMutation.isLoading || unsaveRecipeMutation.isLoading}
                    title={isSaved ? 'Remove from saved' : 'Save recipe'}
                    className={`p-2 rounded-lg transition-colors ${
                      isSaved 
                        ? 'text-red-500 bg-red-50' 
                        : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                    } ${(saveRecipeMutation.isLoading || unsaveRecipeMutation.isLoading) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <Heart className={`w-6 h-6 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                  
                  <button 
                    className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    title="Share recipe"
                  >
                    <Share2 className="w-6 h-6" />
                  </button>
                  
                  {isOwner && (
                    <div className="flex items-center space-x-2">
                      <Link
                        to={`/recipes/${recipe.id}/edit`}
                        className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      >
                        <Edit className="w-6 h-6" />
                      </Link>
                      
                      <button 
                        onClick={handleDeleteRecipe}
                        disabled={deleteRecipeMutation.isLoading}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Delete recipe"
                      >
                        <Trash2 className="w-6 h-6" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recipe Meta */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Prep Time</p>
                  <p className="font-medium">{formatTime(recipe.prepTime)}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Cook Time</p>
                  <p className="font-medium">{formatTime(recipe.cookTime)}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Servings</p>
                  <p className="font-medium">{recipe.servings || 'N/A'}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <div>
                  <p className="text-sm text-gray-500">Difficulty</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    recipe.difficulty === 'Easy' 
                      ? 'bg-green-100 text-green-800'
                      : recipe.difficulty === 'Medium'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {recipe.difficulty || 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Rating */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                {recipe.avgRating ? (
                  <div className="flex items-center space-x-2">
                    {renderStars(Math.round(recipe.avgRating))}
                    <span className="text-lg font-medium">
                      {recipe.avgRating.toFixed(1)}
                    </span>
                    <span className="text-gray-500">
                      ({recipe.ratingCount} ratings)
                    </span>
                  </div>
                ) : (
                  <p className="text-gray-500">No ratings yet</p>
                )}
              </div>
              
              {isAuthenticated && !isOwner && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Rate this recipe:</span>
                  {renderStars(rating || 0, true)}
                </div>
              )}
            </div>

            {/* Author */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {recipe.authorProfileImage ? (
                  <img
                    src={recipe.authorProfileImage}
                    alt={recipe.authorUsername}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-600">
                      {recipe.authorUsername?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div>
                  <p className="font-medium text-gray-900">
                    {recipe.authorUsername}
                  </p>
                  <p className="text-sm text-gray-500">
                    {recipe.createdAt ? new Date(recipe.createdAt).toLocaleDateString() : 'Date not available'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Link
                  to={`/profile/${recipe.authorId}`}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View Profile
                </Link>
                {isAuthenticated && user?.id !== recipe.authorId && (
                  <button
                    onClick={() => setShowMessaging(true)}
                    className="text-green-600 hover:text-green-700 text-sm font-medium"
                  >
                    Message
                  </button>
                )}
              </div>
            </div>

            {/* Social Actions */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <SocialActions
                recipeId={recipe.id}
                authorId={recipe.authorId}
                authorUsername={recipe.authorUsername || ''}
                onMessageClick={() => setShowMessaging(true)}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Ingredients */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Ingredients</h2>
              <ul className="space-y-3">
                {recipe.ingredients?.map((ingredient, index) => (
                  <li key={index} className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0"></div>
                    <span className="text-gray-700">
                      <span className="font-medium">{ingredient.amount}</span>
                      {ingredient.unit && ` ${ingredient.unit}`} {ingredient.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Instructions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Instructions</h2>
              <div className="prose prose-gray max-w-none">
                <p className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                  {recipe.instructions}
                </p>
              </div>
            </div>

            {/* Comments */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Comments ({recipe.commentCount || 0})
              </h2>
              
              {isAuthenticated && (
                <div className="mb-6">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your thoughts about this recipe..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                    rows={3}
                  />
                  <div className="flex justify-end mt-2">
                    <button 
                      onClick={handlePostComment}
                      disabled={commentMutation.isLoading || !comment.trim()}
                      className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {commentMutation.isLoading ? 'Posting...' : 'Post Comment'}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {commentsLoading ? (
                  <LoadingSpinner />
                ) : comments.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    No comments yet. Be the first to share your thoughts!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="border-b border-gray-100 pb-4 last:border-b-0">
                      <div className="flex items-start space-x-3">
                        {comment.profileImage ? (
                          <img
                            src={comment.profileImage}
                            alt={comment.username}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                            <span className="text-xs text-gray-600">
                              {comment.username?.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-gray-900 text-sm">
                              {comment.username}
                            </span>
                            <span className="text-gray-500 text-xs">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-gray-700 text-sm">{comment.content}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Nutrition Info */}
            {recipe.nutrition && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Nutrition Facts</h3>
                <div className="space-y-2">
                  {recipe.nutrition.calories && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Calories</span>
                      <span className="font-medium">{recipe.nutrition.calories}</span>
                    </div>
                  )}
                  {recipe.nutrition.protein && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Protein</span>
                      <span className="font-medium">{recipe.nutrition.protein}g</span>
                    </div>
                  )}
                  {recipe.nutrition.carbohydrates && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Carbs</span>
                      <span className="font-medium">{recipe.nutrition.carbohydrates}g</span>
                    </div>
                  )}
                  {recipe.nutrition.fat && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Fat</span>
                      <span className="font-medium">{recipe.nutrition.fat}g</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tags */}
            {recipe.tags && recipe.tags.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {recipe.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Related Recipes */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">More from {recipe.authorUsername}</h3>
              <p className="text-gray-500 text-center py-4">
                Related recipes coming soon...
              </p>
            </div>
          </div>
        </div>

        {/* Messaging Modal */}
        {showMessaging && (
          <Messaging
            onClose={() => setShowMessaging(false)}
            initialUserId={recipe.authorId}
          />
        )}
      </div>
    </div>
  );
};

export default RecipeDetail;
