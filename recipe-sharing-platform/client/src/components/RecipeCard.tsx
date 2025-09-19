import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, Star, Heart } from 'lucide-react';
import { Recipe } from '../types';
import { useAuth } from '../contexts/AuthContext';
import SocialActions from './SocialActions';

interface RecipeCardProps {
  recipe: Recipe;
  viewMode?: 'grid' | 'list';
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, viewMode = 'grid' }) => {
  const { isAuthenticated } = useAuth();

  const formatTime = (minutes?: number) => {
    if (!minutes) return 'N/A';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const renderStars = (rating?: number) => {
    if (!rating) return null;
    const stars = Math.round(rating);
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= stars ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`}
          />
        ))}
        <span className="text-sm text-gray-600 ml-1">
          ({recipe.ratingCount || 0})
        </span>
      </div>
    );
  };

  if (viewMode === 'list') {
    return (
      <Link to={`/recipes/${recipe.id}`} className="block">
        <div className="recipe-card flex">
          <div className="w-32 h-32 flex-shrink-0">
            {recipe.image_url ? (
              <img
                src={recipe.image_url}
                alt={recipe.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                <span className="text-gray-400 text-2xl">🍽️</span>
              </div>
            )}
          </div>
          
          <div className="flex-1 p-4">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">
                {recipe.title}
              </h3>
              {isAuthenticated && (
                <button 
                  className="text-gray-400 hover:text-red-500 transition-colors"
                  title="Save recipe"
                >
                  <Heart className="w-5 h-5" />
                </button>
              )}
            </div>
            
            {recipe.description && (
              <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                {recipe.description}
              </p>
            )}
            
            <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
              <div className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{formatTime(recipe.prepTime)} prep</span>
              </div>
              <div className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{formatTime(recipe.cookTime)} cook</span>
              </div>
              {recipe.servings && (
                <div className="flex items-center space-x-1">
                  <Users className="w-4 h-4" />
                  <span>{recipe.servings} servings</span>
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between">
              <Link 
                to={`/profile/${recipe.authorId}`}
                className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
              >
                {recipe.authorProfileImage ? (
                  <img
                    src={recipe.authorProfileImage}
                    alt={recipe.authorUsername}
                    className="w-6 h-6 rounded-full"
                  />
                ) : (
                  <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-xs text-gray-600">
                      {recipe.authorUsername?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <span className="text-sm text-gray-600">
                  {recipe.authorUsername}
                </span>
              </Link>
              
              {renderStars(recipe.avgRating)}
            </div>
            
            {/* Social Actions */}
            <div className="mt-3 pt-3 border-t border-gray-100">
              <SocialActions
                recipeId={recipe.id}
                authorId={recipe.authorId}
                authorUsername={recipe.authorUsername || ''}
              />
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Grid view
  return (
    <Link to={`/recipes/${recipe.id}`} className="block">
      <div className="recipe-card">
        <div className="aspect-w-16 aspect-h-12">
          {recipe.image_url ? (
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="w-full h-48 object-cover"
            />
          ) : (
            <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
              <span className="text-gray-400 text-4xl">🍽️</span>
            </div>
          )}
        </div>
        
        <div className="p-4">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
              {recipe.title}
            </h3>
            {isAuthenticated && (
              <button 
                className="text-gray-400 hover:text-red-500 transition-colors ml-2 flex-shrink-0"
                title="Save recipe"
              >
                <Heart className="w-5 h-5" />
              </button>
            )}
          </div>
          
          {recipe.description && (
            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
              {recipe.description}
            </p>
          )}
          
          <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{formatTime(recipe.prepTime)}</span>
            </div>
            {recipe.servings && (
              <div className="flex items-center space-x-1">
                <Users className="w-4 h-4" />
                <span>{recipe.servings}</span>
              </div>
            )}
            {recipe.difficulty && (
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                recipe.difficulty === 'Easy' 
                  ? 'bg-green-100 text-green-800'
                  : recipe.difficulty === 'Medium'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {recipe.difficulty}
              </span>
            )}
          </div>
          
          <div className="flex items-center justify-between">
            <Link 
              to={`/profile/${recipe.authorId}`}
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              {recipe.authorProfileImage ? (
                <img
                  src={recipe.authorProfileImage}
                  alt={recipe.authorUsername}
                  className="w-6 h-6 rounded-full"
                />
              ) : (
                <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-xs text-gray-600">
                    {recipe.authorUsername?.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <span className="text-sm text-gray-600">
                {recipe.authorUsername}
              </span>
            </Link>
            
            {renderStars(recipe.avgRating)}
          </div>
          
          {/* Social Actions */}
          <div className="mt-3 pt-3 border-t border-gray-100">
            <SocialActions
              recipeId={recipe.id}
              authorId={recipe.authorId}
              authorUsername={recipe.authorUsername || ''}
            />
          </div>
        </div>
      </div>
    </Link>
  );
};

export default RecipeCard;
