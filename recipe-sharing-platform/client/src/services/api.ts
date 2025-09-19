import axios from 'axios';
import { 
  AuthResponse, 
  User, 
  Recipe, 
  RecipeComment, 
  ApiResponse, 
  PaginatedResponse, 
  RecipeFilters,
  Ingredient,
  Nutrition,
  RecipeListResponse,
  UserRecipeResponse,
  SavedRecipesResponse,
  Message,
  Conversation,
  PaginationInfo,
  Follow,
  Friend,
  FriendRequest,
  SocialStats
} from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: async (userData: {
    username: string;
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  login: async (credentials: {
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  getProfile: async (): Promise<ApiResponse<{ user: User; stats: any }>> => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  updateProfile: async (userData: FormData): Promise<ApiResponse<{ user: User }>> => {
    const response = await api.put('/auth/profile', userData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

// Recipe API
export const recipeApi = {
  getRecipes: async (filters: RecipeFilters = {}): Promise<RecipeListResponse> => {
    const response = await api.get('/recipes', { params: filters });
    return response.data;
  },

  getRecipe: async (id: number): Promise<ApiResponse<Recipe & { ingredients: Ingredient[]; nutrition: Nutrition; tags: string[] }>> => {
    const response = await api.get(`/recipes/${id}`);
    return response.data;
  },

  createRecipe: async (recipeData: FormData): Promise<ApiResponse<{ recipe: Recipe }>> => {
    const response = await api.post('/recipes', recipeData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  updateRecipe: async (id: number, recipeData: FormData): Promise<ApiResponse<{ recipe: Recipe }>> => {
    const response = await api.put(`/recipes/${id}`, recipeData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  deleteRecipe: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/recipes/${id}`);
    return response.data;
  },

  rateRecipe: async (id: number, rating: number): Promise<ApiResponse<null>> => {
    const response = await api.post(`/recipes/${id}/rate`, { rating });
    return response.data;
  },

  commentOnRecipe: async (id: number, content: string): Promise<ApiResponse<{ comment: RecipeComment }>> => {
    const response = await api.post(`/recipes/${id}/comment`, { content });
    return response.data;
  },

  saveRecipe: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.post(`/recipes/${id}/save`);
    return response.data;
  },

  unsaveRecipe: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/recipes/${id}/save`);
    return response.data;
  },

  getSavedRecipes: async (page: number = 1, limit: number = 10): Promise<SavedRecipesResponse> => {
    const response = await api.get('/recipes/user/saved', { 
      params: { page, limit } 
    });
    return response.data;
  },

  getRecipeComments: async (id: number, page: number = 1, limit: number = 20): Promise<ApiResponse<{ comments: RecipeComment[]; pagination: PaginationInfo }>> => {
    const response = await api.get(`/recipes/${id}/comments`, { 
      params: { page, limit } 
    });
    return response.data;
  },
};

// User API
export const userApi = {
  getUserRecipes: async (userId: number, page: number = 1, limit: number = 10): Promise<UserRecipeResponse> => {
    const response = await api.get(`/users/${userId}/recipes`, { 
      params: { page, limit } 
    });
    return response.data;
  },

  getUserProfile: async (userId: number): Promise<ApiResponse<{ user: User; stats: any }>> => {
    const response = await api.get(`/users/${userId}/profile`);
    return response.data;
  },
};

// Message API
export const messageApi = {
  sendMessage: async (recipientId: number, content: string): Promise<ApiResponse<{ message: Message }>> => {
    const response = await api.post('/messages', { recipientId, content });
    return response.data;
  },

  getConversations: async (): Promise<ApiResponse<{ conversations: Conversation[] }>> => {
    const response = await api.get('/messages/conversations');
    return response.data;
  },

  getMessages: async (userId: number, page: number = 1, limit: number = 50): Promise<PaginatedResponse<Message[]>> => {
    const response = await api.get(`/messages/${userId}`, { 
      params: { page, limit } 
    });
    return response.data;
  },

  markMessagesAsRead: async (senderId?: number): Promise<ApiResponse<null>> => {
    const response = await api.put('/messages/read', { senderId });
    return response.data;
  },
};

// Social API
export const socialApi = {
  // Follow/Unfollow
  followUser: async (userId: number): Promise<ApiResponse<null>> => {
    const response = await api.post(`/social/follow/${userId}`);
    return response.data;
  },

  unfollowUser: async (userId: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/social/follow/${userId}`);
    return response.data;
  },

  getUserFollowers: async (userId: number, page: number = 1, limit: number = 20): Promise<PaginatedResponse<Follow[]>> => {
    const response = await api.get(`/social/followers/${userId}`, { 
      params: { page, limit } 
    });
    return response.data;
  },

  getUserFollowing: async (userId: number, page: number = 1, limit: number = 20): Promise<PaginatedResponse<Follow[]>> => {
    const response = await api.get(`/social/following/${userId}`, { 
      params: { page, limit } 
    });
    return response.data;
  },

  // Friends
  sendFriendRequest: async (userId: number): Promise<ApiResponse<null>> => {
    const response = await api.post(`/social/friends/request/${userId}`);
    return response.data;
  },

  acceptFriendRequest: async (userId: number): Promise<ApiResponse<null>> => {
    const response = await api.post(`/social/friends/accept/${userId}`);
    return response.data;
  },

  rejectFriendRequest: async (userId: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/social/friends/reject/${userId}`);
    return response.data;
  },

  removeFriend: async (userId: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/social/friends/${userId}`);
    return response.data;
  },

  getUserFriends: async (userId: number, page: number = 1, limit: number = 20): Promise<PaginatedResponse<Friend[]>> => {
    const response = await api.get(`/social/friends/${userId}`, { 
      params: { page, limit } 
    });
    return response.data;
  },

  getPendingFriendRequests: async (): Promise<ApiResponse<{ requests: FriendRequest[] }>> => {
    const response = await api.get('/social/friends/requests');
    return response.data;
  },

  // Recipe Social Interactions
  likeRecipe: async (recipeId: number): Promise<ApiResponse<null>> => {
    const response = await api.post(`/social/like/${recipeId}`);
    return response.data;
  },

  unlikeRecipe: async (recipeId: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/social/like/${recipeId}`);
    return response.data;
  },

  shareRecipe: async (recipeId: number, platform: string): Promise<ApiResponse<null>> => {
    const response = await api.post(`/social/share/${recipeId}`, { platform });
    return response.data;
  },

  getRecipeSocialStats: async (recipeId: number): Promise<ApiResponse<SocialStats>> => {
    const response = await api.get(`/social/stats/${recipeId}`);
    return response.data;
  },
};

// AI Chat Bot API
export const chatAPI = {
  getRecommendations: async (message: string) => {
    const response = await api.post('/chat/recommend', { message });
    return response.data;
  },

  getUserPreferences: async (userId: number) => {
    const response = await api.get(`/chat/preferences/${userId}`);
    return response.data;
  },

  updateUserPreferences: async (userId: number, preferences: any) => {
    const response = await api.post(`/chat/preferences/${userId}`, preferences);
    return response.data;
  },
};

// Meal Planning API
export const mealPlanAPI = {
  getMealPlans: async (startDate: string, endDate: string) => {
    const response = await api.get(`/meal-plans?startDate=${startDate}&endDate=${endDate}`);
    return response.data;
  },

  addMealPlan: async (recipeId: number, date: string, mealType: string) => {
    const response = await api.post('/meal-plans', { recipe_id: recipeId, date, meal_type: mealType });
    return response.data;
  },

  removeMealPlan: async (id: number) => {
    const response = await api.delete(`/meal-plans/${id}`);
    return response.data;
  },

  getMealPlanStats: async () => {
    const response = await api.get('/meal-plans/stats');
    return response.data;
  },
};

// Shopping List API
export const shoppingListAPI = {
  getShoppingList: async () => {
    const response = await api.get('/shopping-list');
    return response.data;
  },

  addItem: async (item: { name: string; amount?: string; unit?: string; category?: string }) => {
    const response = await api.post('/shopping-list', item);
    return response.data;
  },

  addRecipes: async (recipeIds: number[]) => {
    const response = await api.post('/shopping-list/add-recipes', { recipeIds });
    return response.data;
  },

  toggleItem: async (id: string) => {
    const response = await api.patch(`/shopping-list/${id}/toggle`);
    return response.data;
  },

  removeItem: async (id: string) => {
    const response = await api.delete(`/shopping-list/${id}`);
    return response.data;
  },

  clearCompleted: async () => {
    const response = await api.delete('/shopping-list/clear-completed');
    return response.data;
  },
};

// Recipe Reviews API
export const recipeReviewAPI = {
  getReviews: async (recipeId: number) => {
    const response = await api.get(`/recipe-reviews/${recipeId}/reviews`);
    return response.data;
  },

  addReview: async (recipeId: number, rating: number, comment: string) => {
    const response = await api.post(`/recipe-reviews/${recipeId}/reviews`, { rating, comment });
    return response.data;
  },

  deleteReview: async (recipeId: number, reviewId: number) => {
    const response = await api.delete(`/recipe-reviews/${recipeId}/reviews/${reviewId}`);
    return response.data;
  },

  getRating: async (recipeId: number) => {
    const response = await api.get(`/recipe-reviews/${recipeId}/rating`);
    return response.data;
  },

  addRating: async (recipeId: number, rating: number) => {
    const response = await api.post(`/recipe-reviews/${recipeId}/rating`, { rating });
    return response.data;
  },
};

// Advanced Search API
export const searchAPI = {
  searchRecipes: async (filters: {
    q?: string;
    cuisine?: string[];
    difficulty?: string[];
    cookingTime?: string[];
    dietary?: string[];
    minRating?: number;
  }) => {
    const params = new URLSearchParams();
    
    if (filters.q) params.append('q', filters.q);
    if (filters.cuisine) filters.cuisine.forEach(c => params.append('cuisine', c));
    if (filters.difficulty) filters.difficulty.forEach(d => params.append('difficulty', d));
    if (filters.cookingTime) filters.cookingTime.forEach(t => params.append('cookingTime', t));
    if (filters.dietary) filters.dietary.forEach(d => params.append('dietary', d));
    if (filters.minRating) params.append('minRating', filters.minRating.toString());

    const response = await api.get(`/search/search?${params.toString()}`);
    return response.data;
  },

  getSuggestions: async (query: string) => {
    const response = await api.get(`/search/suggestions?q=${encodeURIComponent(query)}`);
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get('/search/filters');
    return response.data;
  },
};

export default api;
