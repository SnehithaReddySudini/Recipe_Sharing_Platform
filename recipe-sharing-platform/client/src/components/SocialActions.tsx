import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { Heart, Share2, UserPlus, UserMinus, MessageCircle } from 'lucide-react';
import { socialApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

interface SocialActionsProps {
  recipeId: number;
  authorId: number;
  authorUsername: string;
  onMessageClick?: () => void;
}

const SocialActions: React.FC<SocialActionsProps> = ({ 
  recipeId, 
  authorId, 
  onMessageClick 
}) => {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isFollowing, setIsFollowing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Get social stats
  const { data: statsData } = useQuery(
    ['recipe-social-stats', recipeId],
    () => socialApi.getRecipeSocialStats(recipeId),
    {
      enabled: !!recipeId,
    }
  );

  // Like/Unlike mutations
  const likeMutation = useMutation(socialApi.likeRecipe, {
    onSuccess: () => {
      queryClient.invalidateQueries(['recipe-social-stats', recipeId]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to like recipe');
    },
  });

  const unlikeMutation = useMutation(socialApi.unlikeRecipe, {
    onSuccess: () => {
      queryClient.invalidateQueries(['recipe-social-stats', recipeId]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to unlike recipe');
    },
  });

  // Follow/Unfollow mutations
  const followMutation = useMutation(socialApi.followUser, {
    onSuccess: () => {
      setIsFollowing(true);
      queryClient.invalidateQueries(['user-profile', authorId]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to follow user');
    },
  });

  const unfollowMutation = useMutation(socialApi.unfollowUser, {
    onSuccess: () => {
      setIsFollowing(false);
      queryClient.invalidateQueries(['user-profile', authorId]);
    },
    onError: (error: any) => {
      alert(error.response?.data?.error || 'Failed to unfollow user');
    },
  });

  // Share mutation
  const shareMutation = useMutation(
    ({ recipeId, platform }: { recipeId: number; platform: string }) => 
      socialApi.shareRecipe(recipeId, platform),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['recipe-social-stats', recipeId]);
        setShowShareModal(false);
      },
      onError: (error: any) => {
        alert(error.response?.data?.error || 'Failed to share recipe');
      },
    }
  );

  const stats = statsData?.data;
  const isOwner = user?.id === authorId;
  const canInteract = isAuthenticated && !isOwner;

  const handleLike = () => {
    if (stats?.userLiked) {
      unlikeMutation.mutate(recipeId);
    } else {
      likeMutation.mutate(recipeId);
    }
  };

  const handleFollow = () => {
    if (isFollowing) {
      unfollowMutation.mutate(authorId);
    } else {
      followMutation.mutate(authorId);
    }
  };

  const handleShare = (platform: string) => {
    shareMutation.mutate({ recipeId, platform });
  };

  const copyToClipboard = () => {
    const url = `${window.location.origin}/recipes/${recipeId}`;
    navigator.clipboard.writeText(url);
    alert('Recipe link copied to clipboard!');
  };

  return (
    <>
      <div className="flex items-center space-x-4">
        {/* Like Button */}
        {canInteract && (
          <button
            onClick={handleLike}
            disabled={likeMutation.isLoading || unlikeMutation.isLoading}
            className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors ${
              stats?.userLiked
                ? 'text-red-500 bg-red-50'
                : 'text-gray-600 hover:text-red-500 hover:bg-red-50'
            } ${(likeMutation.isLoading || unlikeMutation.isLoading) ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Heart className={`w-5 h-5 ${stats?.userLiked ? 'fill-current' : ''}`} />
            <span className="text-sm font-medium">{stats?.likes || 0}</span>
          </button>
        )}

        {/* Share Button */}
        <button
          onClick={() => setShowShareModal(true)}
          className="flex items-center space-x-1 px-3 py-2 rounded-lg text-gray-600 hover:text-blue-500 hover:bg-blue-50 transition-colors"
        >
          <Share2 className="w-5 h-5" />
          <span className="text-sm font-medium">{stats?.shares || 0}</span>
        </button>

        {/* Follow Button */}
        {canInteract && (
          <button
            onClick={handleFollow}
            disabled={followMutation.isLoading || unfollowMutation.isLoading}
            className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors ${
              isFollowing
                ? 'text-blue-500 bg-blue-50'
                : 'text-gray-600 hover:text-blue-500 hover:bg-blue-50'
            } ${(followMutation.isLoading || unfollowMutation.isLoading) ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isFollowing ? (
              <>
                <UserMinus className="w-5 h-5" />
                <span className="text-sm font-medium">Unfollow</span>
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                <span className="text-sm font-medium">Follow</span>
              </>
            )}
          </button>
        )}

        {/* Message Button */}
        {canInteract && onMessageClick && (
          <button
            onClick={onMessageClick}
            className="flex items-center space-x-1 px-3 py-2 rounded-lg text-gray-600 hover:text-green-500 hover:bg-green-50 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-sm font-medium">Message</span>
          </button>
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Share Recipe</h3>
            
            <div className="space-y-3">
              <button
                onClick={() => handleShare('facebook')}
                disabled={shareMutation.isLoading}
                className="w-full flex items-center space-x-3 p-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <span className="text-lg">📘</span>
                <span>Share on Facebook</span>
              </button>
              
              <button
                onClick={() => handleShare('twitter')}
                disabled={shareMutation.isLoading}
                className="w-full flex items-center space-x-3 p-3 rounded-lg bg-blue-400 text-white hover:bg-blue-500 transition-colors disabled:opacity-50"
              >
                <span className="text-lg">🐦</span>
                <span>Share on Twitter</span>
              </button>
              
              <button
                onClick={() => handleShare('whatsapp')}
                disabled={shareMutation.isLoading}
                className="w-full flex items-center space-x-3 p-3 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                <span className="text-lg">💬</span>
                <span>Share on WhatsApp</span>
              </button>
              
              <button
                onClick={copyToClipboard}
                className="w-full flex items-center space-x-3 p-3 rounded-lg bg-gray-600 text-white hover:bg-gray-700 transition-colors"
              >
                <span className="text-lg">📋</span>
                <span>Copy Link</span>
              </button>
            </div>
            
            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SocialActions;
