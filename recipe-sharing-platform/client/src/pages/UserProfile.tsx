import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { ArrowLeft, Calendar, User, MessageCircle } from 'lucide-react';
import { userApi, socialApi } from '../services/api';
import { Recipe } from '../types';
import RecipeCard from '../components/RecipeCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Messaging from '../components/Messaging';
import { useAuth } from '../contexts/AuthContext';
import { useMutation } from 'react-query';

const UserProfile: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser, isAuthenticated } = useAuth();
  const [page, setPage] = useState(1);
  const [showMessaging, setShowMessaging] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const limit = 12;

  const { data: profileData, isLoading: profileLoading } = useQuery(
    ['user-profile', userId],
    () => userApi.getUserProfile(Number(userId)),
    {
      enabled: !!userId,
    }
  );

  const { data: recipesData, isLoading: recipesLoading } = useQuery(
    ['user-recipes', userId, page],
    () => userApi.getUserRecipes(Number(userId), page, limit),
    {
      enabled: !!userId,
    }
  );

  // Follow/Unfollow mutations
  const followMutation = useMutation(socialApi.followUser, {
    onSuccess: () => {
      setIsFollowing(true);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to follow user');
    },
  });

  const unfollowMutation = useMutation(socialApi.unfollowUser, {
    onSuccess: () => {
      setIsFollowing(false);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to unfollow user');
    },
  });

  // Friend request mutation
  const friendRequestMutation = useMutation(socialApi.sendFriendRequest, {
    onSuccess: () => {
      alert('Friend request sent!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to send friend request');
    },
  });

  const handleFollow = () => {
    if (isFollowing) {
      unfollowMutation.mutate(Number(userId));
    } else {
      followMutation.mutate(Number(userId));
    }
  };

  const handleFriendRequest = () => {
    friendRequestMutation.mutate(Number(userId));
  };

  if (profileLoading) {
    return <LoadingSpinner className="min-h-screen" />;
  }

  if (!profileData?.data?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">User not found</h2>
          <p className="text-gray-600 mb-4">The user you're looking for doesn't exist.</p>
          <Link to="/" className="btn-primary">
            Browse Recipes
          </Link>
        </div>
      </div>
    );
  }

  const user = profileData.data.user;
  const recipes = recipesData?.data?.recipes || [];
  const pagination = recipesData?.data?.pagination;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Recipes
          </Link>
        </div>

        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
            {/* Profile Image */}
            <div className="flex-shrink-0">
              {user.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.username}
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-2xl font-medium text-gray-600">
                    {user.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {user.username}
              </h1>
              {user.firstName && user.lastName && (
                <p className="text-lg text-gray-600 mb-2">
                  {user.firstName} {user.lastName}
                </p>
              )}
              {user.bio && (
                <p className="text-gray-700 mb-4 max-w-2xl">
                  {user.bio}
                </p>
              )}
              
              <div className="flex flex-wrap items-center space-x-6 text-sm text-gray-500">
                <div className="flex items-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <User className="w-4 h-4" />
                  <span>{pagination?.total || 0} recipes</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3">
              {isAuthenticated && currentUser?.id !== user.id && (
                <>
                  <button 
                    onClick={handleFollow}
                    disabled={followMutation.isLoading || unfollowMutation.isLoading}
                    className={`btn-secondary ${
                      isFollowing ? 'bg-blue-100 text-blue-700' : ''
                    } ${(followMutation.isLoading || unfollowMutation.isLoading) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {isFollowing ? 'Unfollow' : 'Follow'}
                  </button>
                  
                  <button 
                    onClick={handleFriendRequest}
                    disabled={friendRequestMutation.isLoading}
                    className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add Friend
                  </button>
                  
                  <button 
                    onClick={() => setShowMessaging(true)}
                    className="btn-secondary"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Message
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Recipes Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Recipes by {user.username}
            </h2>
            {pagination && (
              <p className="text-gray-600">
                {pagination.total} recipe{pagination.total !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          {recipesLoading ? (
            <LoadingSpinner />
          ) : recipes.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                <User className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No recipes yet</h3>
              <p className="text-gray-600">
                {user.username} hasn't shared any recipes yet.
              </p>
            </div>
          ) : (
            <>
              {/* Recipe Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {recipes.map((recipe: Recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    viewMode="grid"
                  />
                ))}
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex justify-center mt-8">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={!pagination.hasPrev}
                      className="px-3 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Previous
                    </button>
                    
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(pageNum => (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`px-3 py-2 border rounded-lg ${
                          pageNum === page
                            ? 'bg-primary-500 text-white border-primary-500'
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={!pagination.hasNext}
                      className="px-3 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Messaging Modal */}
      {showMessaging && (
        <Messaging
          onClose={() => setShowMessaging(false)}
          initialUserId={user.id}
        />
      )}
    </div>
  );
};

export default UserProfile;
