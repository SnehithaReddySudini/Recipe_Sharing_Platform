import React from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { userApi, recipeApi } from '../services/api';
import { Edit, Plus, Heart, Star, Trash2 } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch user's recipes
  const { data: userRecipes, isLoading: recipesLoading } = useQuery(
    ['userRecipes', user?.id],
    () => userApi.getUserRecipes(user?.id || 0),
    {
      enabled: !!user?.id,
    }
  );

  // Fetch user profile with stats
  const { data: profileData } = useQuery(
    ['userProfile', user?.id],
    () => userApi.getUserProfile(user?.id || 0),
    {
      enabled: !!user?.id,
    }
  );

  const recipes = userRecipes?.data?.recipes || [];
  const stats = profileData?.data?.stats || { recipeCount: 0, savedCount: 0, avgRating: 0 };

  const deleteRecipeMutation = useMutation(recipeApi.deleteRecipe, {
    onSuccess: () => {
      queryClient.invalidateQueries(['userRecipes', user?.id]);
      queryClient.invalidateQueries(['userProfile', user?.id]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to delete recipe');
    },
  });

  const handleDeleteRecipe = (recipeId: number) => {
    if (window.confirm('Are you sure you want to delete this recipe? This action cannot be undone.')) {
      deleteRecipeMutation.mutate(recipeId);
    }
  };

  const handleCreateRecipe = () => {
    navigate('/create-recipe');
  };

  const handleEditRecipe = (recipeId: number) => {
    navigate(`/recipes/${recipeId}/edit`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8">
          <div className="flex items-center space-x-6">
            <div className="w-24 h-24 bg-gray-300 rounded-full flex items-center justify-center">
              {user?.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.username}
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <span className="text-2xl text-gray-600">
                  {user?.username?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {user?.firstName} {user?.lastName}
              </h1>
              <p className="text-lg text-gray-600 mb-2">@{user?.username}</p>
              {user?.bio && (
                <p className="text-gray-600 mb-4">{user.bio}</p>
              )}
              <p className="text-sm text-gray-500">
                Member since {new Date(user?.createdAt || '').toLocaleDateString()}
              </p>
            </div>
            
            <button 
              onClick={() => navigate('/profile/edit')}
              className="btn-outline"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Plus className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stats.recipeCount || recipes.length}</h3>
            <p className="text-gray-600">Recipes Created</p>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Heart className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stats.savedCount || 0}</h3>
            <p className="text-gray-600">Saved Recipes</p>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Star className="w-6 h-6 text-yellow-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stats.avgRating?.toFixed(1) || '0.0'}</h3>
            <p className="text-gray-600">Average Rating</p>
          </div>
        </div>

        {/* My Recipes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">My Recipes</h2>
            <button 
              onClick={handleCreateRecipe}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Recipe
            </button>
          </div>
          
          {recipesLoading ? (
            <div className="text-center py-12">
              <LoadingSpinner />
            </div>
          ) : recipes.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🍳</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No recipes yet</h3>
              <p className="text-gray-600 mb-4">
                Start sharing your culinary creations with the community!
              </p>
              <button 
                onClick={handleCreateRecipe}
                className="btn-primary"
              >
                Create Your First Recipe
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recipes.map((recipe: any) => (
                <div key={recipe.id} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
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
                    <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                      {recipe.title}
                    </h3>
                    {recipe.description && (
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {recipe.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>{recipe.prepTime}m prep</span>
                        {recipe.servings && <span>{recipe.servings} servings</span>}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEditRecipe(recipe.id)}
                          className="text-blue-600 hover:text-blue-800"
                          title="Edit recipe"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteRecipe(recipe.id)}
                          disabled={deleteRecipeMutation.isLoading}
                          className="text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete recipe"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
