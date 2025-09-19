import React, { useState, useEffect } from 'react';
import { Search, Filter, Clock, Users, Star, ChefHat, Heart } from 'lucide-react';

interface FilterOptions {
  cuisine: string[];
  difficulty: string[];
  cookingTime: string[];
  dietaryRestrictions: string[];
  rating: number;
}

interface Recipe {
  id: number;
  title: string;
  description: string;
  prep_time: number;
  cook_time: number;
  servings: number;
  difficulty: string;
  cuisine: string;
  image_url: string;
  author_id: number;
  created_at: string;
  average_rating?: number;
  total_reviews?: number;
}

const AdvancedSearch: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    cuisine: [],
    difficulty: [],
    cookingTime: [],
    dietaryRestrictions: [],
    rating: 0
  });

  const cuisineOptions = [
    'Italian', 'Chinese', 'Mexican', 'Indian', 'Thai', 'Japanese', 'French',
    'Mediterranean', 'American', 'Korean', 'Vietnamese', 'Greek', 'Spanish'
  ];

  const difficultyOptions = ['Easy', 'Medium', 'Hard'];
  const cookingTimeOptions = ['Quick (15-30 min)', 'Medium (30-60 min)', 'Long (60+ min)'];
  const dietaryOptions = [
    'Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo',
    'Low-Carb', 'Halal', 'Kosher', 'Nut-Free'
  ];

  const handleSearch = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (searchQuery.trim()) {
        queryParams.append('q', searchQuery.trim());
      }
      
      if (filters.cuisine.length > 0) {
        queryParams.append('cuisine', filters.cuisine.join(','));
      }
      
      if (filters.difficulty.length > 0) {
        queryParams.append('difficulty', filters.difficulty.join(','));
      }
      
      if (filters.cookingTime.length > 0) {
        queryParams.append('cookingTime', filters.cookingTime.join(','));
      }
      
      if (filters.dietaryRestrictions.length > 0) {
        queryParams.append('dietary', filters.dietaryRestrictions.join(','));
      }
      
      if (filters.rating > 0) {
        queryParams.append('minRating', filters.rating.toString());
      }

      const response = await fetch(`/api/recipes/search?${queryParams}`);
      if (response.ok) {
        const data = await response.json();
        setRecipes(data);
      }
    } catch (error) {
      console.error('Error searching recipes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFilter = (category: keyof FilterOptions, value: string) => {
    setFilters(prev => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter(item => item !== value)
        : [...prev[category], value]
    }));
  };

  const clearFilters = () => {
    setFilters({
      cuisine: [],
      difficulty: [],
      cookingTime: [],
      dietaryRestrictions: [],
      rating: 0
    });
  };

  const getActiveFiltersCount = () => {
    return Object.values(filters).reduce((count, filter) => {
      if (Array.isArray(filter)) {
        return count + filter.length;
      }
      return count + (filter > 0 ? 1 : 0);
    }, 0);
  };

  useEffect(() => {
    handleSearch();
  }, []);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        {/* Search Bar */}
        <div className="flex gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search recipes by name, ingredients, or cuisine..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-3 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              showFilters || getActiveFiltersCount() > 0
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Filter size={20} />
            Filters
            {getActiveFiltersCount() > 0 && (
              <span className="bg-white text-blue-600 rounded-full px-2 py-1 text-xs font-bold">
                {getActiveFiltersCount()}
              </span>
            )}
          </button>
          <button
            onClick={handleSearch}
            disabled={isLoading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium"
          >
            {isLoading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="border-t pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Cuisine Filter */}
              <div>
                <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                  <ChefHat size={16} />
                  Cuisine
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {cuisineOptions.map((cuisine) => (
                    <label key={cuisine} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.cuisine.includes(cuisine)}
                        onChange={() => toggleFilter('cuisine', cuisine)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{cuisine}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Difficulty Filter */}
              <div>
                <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                  <Star size={16} />
                  Difficulty
                </h4>
                <div className="space-y-2">
                  {difficultyOptions.map((difficulty) => (
                    <label key={difficulty} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.difficulty.includes(difficulty)}
                        onChange={() => toggleFilter('difficulty', difficulty)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{difficulty}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Cooking Time Filter */}
              <div>
                <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                  <Clock size={16} />
                  Cooking Time
                </h4>
                <div className="space-y-2">
                  {cookingTimeOptions.map((time) => (
                    <label key={time} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.cookingTime.includes(time)}
                        onChange={() => toggleFilter('cookingTime', time)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{time}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Dietary Restrictions Filter */}
              <div>
                <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                  <Heart size={16} />
                  Dietary
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {dietaryOptions.map((dietary) => (
                    <label key={dietary} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.dietaryRestrictions.includes(dietary)}
                        onChange={() => toggleFilter('dietaryRestrictions', dietary)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{dietary}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Rating Filter */}
            <div className="mt-6">
              <h4 className="font-medium text-gray-800 mb-3">Minimum Rating</h4>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setFilters(prev => ({ ...prev, rating: star }))}
                    className={`p-2 rounded-lg transition-colors ${
                      filters.rating >= star
                        ? 'bg-yellow-100 text-yellow-600'
                        : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                    }`}
                  >
                    <Star size={20} className={filters.rating >= star ? 'fill-current' : ''} />
                  </button>
                ))}
                {filters.rating > 0 && (
                  <button
                    onClick={() => setFilters(prev => ({ ...prev, rating: 0 }))}
                    className="ml-2 text-sm text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Clear Filters */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-gray-600 hover:text-gray-700 font-medium"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-800">
            Search Results ({recipes.length} recipes found)
          </h3>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : recipes.length === 0 ? (
          <div className="text-center py-12">
            <Search className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No recipes found</h3>
            <p className="text-gray-500">Try adjusting your search criteria or filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recipes.map((recipe) => (
              <div key={recipe.id} className="bg-gray-50 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                {recipe.image_url && (
                  <img
                    src={recipe.image_url}
                    alt={recipe.title}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-4">
                  <h4 className="font-semibold text-gray-800 mb-2 line-clamp-2">{recipe.title}</h4>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{recipe.description}</p>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                    <div className="flex items-center gap-1">
                      <Clock size={14} />
                      <span>{recipe.prep_time + recipe.cook_time} min</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users size={14} />
                      <span>{recipe.servings} servings</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star size={14} />
                      <span>{recipe.average_rating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                      {recipe.cuisine}
                    </span>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                      {recipe.difficulty}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdvancedSearch;
