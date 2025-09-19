import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Heart, Clock, Users, Star } from 'lucide-react';
import { recipeApi } from '../services/api';
import { Recipe } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import { Link } from 'react-router-dom';

const SavedRecipes: React.FC = () => {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const limit = 12;

  const { data, isLoading, error } = useQuery(
    ['savedRecipes', page],
    () => recipeApi.getSavedRecipes(page, limit),
    {
      keepPreviousData: true,
    }
  );

  const unsaveRecipeMutation = useMutation(recipeApi.unsaveRecipe, {
    onSuccess: () => {
      queryClient.invalidateQueries(['savedRecipes']);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to unsave recipe');
    },
  });

  const handleUnsaveRecipe = (recipeId: number) => {
    if (window.confirm('Remove this recipe from your saved recipes?')) {
      unsaveRecipeMutation.mutate(recipeId);
    }
  };

  const formatTime = (minutes?: number) => {
    if (!minutes) return 'N/A';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  if (isLoading) {
    return <LoadingSpinner className="min-h-screen" />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error loading saved recipes</h2>
          <p className="text-gray-600 mb-4">Something went wrong while fetching your saved recipes.</p>
        </div>
      </div>
    );
  }

  const recipes = data?.data.recipes || [];
  const pagination = data?.data.pagination;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Saved Recipes</h1>
          <p className="text-gray-600">
            Your favorite recipes in one place
            {pagination && ` (${pagination.total} recipe${pagination.total !== 1 ? 's' : ''})`}
          </p>
        </div>

        {recipes.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">No saved recipes yet</h2>
              <p className="text-gray-600 mb-6">
                Start exploring recipes and save your favorites to see them here.
              </p>
              <Link to="/" className="btn-primary">
                Browse Recipes
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {recipes.map((recipe: Recipe) => (
                <div key={recipe.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                  <Link to={`/recipes/${recipe.id}`} className="block">
                    <div className="aspect-w-16 aspect-h-9 bg-gray-200">
                      {recipe.image_url ? (
                        <img
                          src={recipe.image_url}
                          alt={recipe.title}
                          className="w-full h-48 object-cover"
                        />
                      ) : (
                        <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                          <span className="text-gray-400">No image</span>
                        </div>
                      )}
                    </div>
                  </Link>
                  
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <Link to={`/recipes/${recipe.id}`} className="block flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 hover:text-blue-600 transition-colors">
                          {recipe.title}
                        </h3>
                      </Link>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleUnsaveRecipe(recipe.id);
                        }}
                        className="ml-2 p-1 text-red-500 hover:text-red-600 transition-colors"
                        title="Remove from saved"
                        disabled={unsaveRecipeMutation.isLoading}
                      >
                        <Heart className="w-5 h-5 fill-current" />
                      </button>
                    </div>

                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                      {recipe.description}
                    </p>

                    <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          <span>{formatTime(recipe.prepTime)}</span>
                        </div>
                        <div className="flex items-center">
                          <Users className="w-4 h-4 mr-1" />
                          <span>{recipe.servings || 'N/A'}</span>
                        </div>
                      </div>
                      {recipe.avgRating && (
                        <div className="flex items-center">
                          <Star className="w-4 h-4 mr-1 text-yellow-400 fill-current" />
                          <span>{recipe.avgRating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">
                        by {recipe.authorUsername}
                      </span>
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
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={!pagination.hasPrev}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-gray-700">
                  Page {page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={!pagination.hasNext}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SavedRecipes;
