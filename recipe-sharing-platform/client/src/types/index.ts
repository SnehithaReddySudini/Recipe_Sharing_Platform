export interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  profileImage?: string;
  createdAt: string;
}

export interface Recipe {
  id: number;
  title: string;
  description?: string;
  instructions: string;
  prepTime?: number;
  cookTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  cuisine?: string;
  image_url?: string;
  authorId: number;
  categoryId?: number;
  createdAt: string;
  updatedAt: string;
  authorUsername?: string;
  authorProfileImage?: string;
  categoryName?: string;
  avgRating?: number;
  ratingCount?: number;
  commentCount?: number;
  userRating?: number;
  isSavedByUser?: boolean;
}

export interface Ingredient {
  id?: number;
  name: string;
  amount: string;
  unit?: string;
}

export interface Nutrition {
  id?: number;
  calories?: number;
  protein?: number;
  carbohydrates?: number;
  fat?: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  cholesterol?: number;
}

export interface RecipeComment {
  id: number;
  recipeId: number;
  userId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  username?: string;
  profileImage?: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
}

export interface Tag {
  id: number;
  name: string;
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T & {
    pagination: PaginationInfo;
  };
}

// Specific interface for recipe list responses
export interface RecipeListResponse {
  success: boolean;
  data: {
    recipes: Recipe[];
    pagination: PaginationInfo;
  };
}

// Specific interface for user recipe responses
export interface UserRecipeResponse {
  success: boolean;
  data: {
    user: any;
    recipes: Recipe[];
    pagination: PaginationInfo;
  };
}

export interface SavedRecipesResponse {
  success: boolean;
  data: {
    recipes: Recipe[];
    pagination: PaginationInfo;
  };
}

export interface RecipeFilters {
  page?: number;
  limit?: number;
  category?: string;
  cuisine?: string;
  difficulty?: string;
  tags?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface Message {
  id: number;
  senderId: number;
  recipientId: number;
  content: string;
  isRead: boolean;
  createdAt: string;
  senderUsername?: string;
  senderProfileImage?: string;
}

export interface Conversation {
  otherUserId: number;
  otherUsername: string;
  otherProfileImage?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export interface Follow {
  id: number;
  username: string;
  profileImage?: string;
  bio?: string;
  followedAt: string;
}

export interface Friend {
  id: number;
  username: string;
  profileImage?: string;
  bio?: string;
  friendsSince: string;
}

export interface FriendRequest {
  id: number;
  username: string;
  profileImage?: string;
  bio?: string;
  requestedAt: string;
}

export interface SocialStats {
  likes: number;
  shares: number;
  comments: number;
  userLiked: boolean;
}

export interface ShareData {
  platform: string;
  url?: string;
}