import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from 'react-query';
import { ArrowLeft, Plus, X, Upload, Save, Eye } from 'lucide-react';
import { recipeApi } from '../services/api';
import { Ingredient, Nutrition } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

interface RecipeFormData {
  title: string;
  description: string;
  instructions: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  cuisine: string;
  categoryId: number;
  image: File | null;
  ingredients: Ingredient[];
  nutrition: Nutrition;
  tags: string[];
}

const CreateRecipe: React.FC = () => {
  const navigate = useNavigate();
  const [isPreview, setIsPreview] = useState(false);
  
  const [formData, setFormData] = useState<RecipeFormData>({
    title: '',
    description: '',
    instructions: '',
    prepTime: 0,
    cookTime: 0,
    servings: 1,
    difficulty: 'Easy',
    cuisine: '',
    categoryId: 1,
    image: null,
    ingredients: [{ name: '', amount: '', unit: '' }],
    nutrition: {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
      cholesterol: 0,
    },
    tags: [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tagInput, setTagInput] = useState('');

  // Get categories for dropdown
  const { data: categoriesData } = useQuery('categories', async () => {
    // Mock categories - you can replace with actual API call
    return {
      success: true,
      data: [
        { id: 1, name: 'Appetizer' },
        { id: 2, name: 'Main Course' },
        { id: 3, name: 'Dessert' },
        { id: 4, name: 'Soup' },
        { id: 5, name: 'Salad' },
        { id: 6, name: 'Breakfast' },
        { id: 7, name: 'Lunch' },
        { id: 8, name: 'Dinner' },
        { id: 9, name: 'Snack' },
        { id: 10, name: 'Beverage' },
      ]
    };
  });

  const categories = categoriesData?.data || [];

  // Create recipe mutation
  const createRecipeMutation = useMutation(recipeApi.createRecipe, {
    onSuccess: (response) => {
      if (response.success) {
        navigate(`/recipes/${response.data?.recipe.id}`);
      }
    },
    onError: (error: any) => {
      setErrors({ submit: error.response?.data?.error || 'Failed to create recipe' });
    },
  });

  const handleInputChange = (field: keyof RecipeFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleIngredientChange = (index: number, field: keyof Ingredient, value: string) => {
    const newIngredients = [...formData.ingredients];
    newIngredients[index] = { ...newIngredients[index], [field]: value };
    handleInputChange('ingredients', newIngredients);
  };

  const addIngredient = () => {
    handleInputChange('ingredients', [...formData.ingredients, { name: '', amount: '', unit: '' }]);
  };

  const removeIngredient = (index: number) => {
    const newIngredients = formData.ingredients.filter((_, i) => i !== index);
    handleInputChange('ingredients', newIngredients);
  };

  const handleNutritionChange = (field: keyof Nutrition, value: number) => {
    handleInputChange('nutrition', { ...formData.nutrition, [field]: value });
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      handleInputChange('tags', [...formData.tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    handleInputChange('tags', formData.tags.filter(tag => tag !== tagToRemove));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleInputChange('image', file);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.instructions.trim()) newErrors.instructions = 'Instructions are required';
    if (formData.prepTime <= 0) newErrors.prepTime = 'Prep time must be greater than 0';
    if (formData.cookTime <= 0) newErrors.cookTime = 'Cook time must be greater than 0';
    if (formData.servings <= 0) newErrors.servings = 'Servings must be greater than 0';
    if (!formData.cuisine.trim()) newErrors.cuisine = 'Cuisine is required';
    if (formData.ingredients.some(ing => !ing.name.trim())) {
      newErrors.ingredients = 'All ingredients must have names';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const formDataToSend = new FormData();
    formDataToSend.append('title', formData.title);
    formDataToSend.append('description', formData.description);
    formDataToSend.append('instructions', formData.instructions);
    formDataToSend.append('prepTime', formData.prepTime.toString());
    formDataToSend.append('cookTime', formData.cookTime.toString());
    formDataToSend.append('servings', formData.servings.toString());
    formDataToSend.append('difficulty', formData.difficulty);
    formDataToSend.append('cuisine', formData.cuisine);
    formDataToSend.append('categoryId', formData.categoryId.toString());
    formDataToSend.append('ingredients', JSON.stringify(formData.ingredients.filter(ing => ing.name.trim())));
    formDataToSend.append('nutrition', JSON.stringify(formData.nutrition));
    formDataToSend.append('tags', JSON.stringify(formData.tags));
    
    if (formData.image) {
      formDataToSend.append('image', formData.image);
    }

    createRecipeMutation.mutate(formDataToSend);
  };

  if (isPreview) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <button
              onClick={() => setIsPreview(false)}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Edit</span>
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{formData.title}</h1>
            <p className="text-gray-600 mb-6">{formData.description}</p>
            
            {formData.image && (
              <div className="mb-6">
                <img 
                  src={URL.createObjectURL(formData.image)} 
                  alt={formData.title}
                  className="w-full h-64 object-cover rounded-lg"
                />
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-primary-600">{formData.prepTime}m</div>
                <div className="text-sm text-gray-600">Prep Time</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-primary-600">{formData.cookTime}m</div>
                <div className="text-sm text-gray-600">Cook Time</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-primary-600">{formData.servings}</div>
                <div className="text-sm text-gray-600">Servings</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-primary-600">{formData.difficulty}</div>
                <div className="text-sm text-gray-600">Difficulty</div>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Ingredients</h2>
              <ul className="space-y-2">
                {formData.ingredients.filter(ing => ing.name.trim()).map((ingredient, index) => (
                  <li key={index} className="flex items-center space-x-2">
                    <span className="text-primary-600">•</span>
                    <span>{ingredient.amount} {ingredient.unit} {ingredient.name}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Instructions</h2>
              <div className="whitespace-pre-line text-gray-700">
                {formData.instructions}
              </div>
            </div>

            {formData.tags.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Tags</h2>
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span key={index} className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Header */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Create Recipe</h1>
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setIsPreview(true)}
                  className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview</span>
                </button>
                <button
                  type="submit"
                  disabled={createRecipeMutation.isLoading}
                  className="flex items-center space-x-2 px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {createRecipeMutation.isLoading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Create Recipe</span>
                </button>
              </div>
            </div>

            {errors.submit && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600">{errors.submit}</p>
              </div>
            )}
          </div>

          {/* Basic Information */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipe Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className={`w-full input-field ${errors.title ? 'border-red-300' : ''}`}
                  placeholder="Enter recipe title"
                  title="Recipe title"
                />
                {errors.title && <p className="text-red-600 text-sm mt-1">{errors.title}</p>}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className={`w-full input-field ${errors.description ? 'border-red-300' : ''}`}
                  rows={3}
                  placeholder="Brief description of your recipe"
                  title="Recipe description"
                />
                {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cuisine *
                </label>
                <input
                  type="text"
                  value={formData.cuisine}
                  onChange={(e) => handleInputChange('cuisine', e.target.value)}
                  className={`w-full input-field ${errors.cuisine ? 'border-red-300' : ''}`}
                  placeholder="e.g., Italian, Mexican, Asian"
                  title="Cuisine type"
                />
                {errors.cuisine && <p className="text-red-600 text-sm mt-1">{errors.cuisine}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => handleInputChange('categoryId', parseInt(e.target.value))}
                  className="w-full input-field"
                  title="Select category"
                >
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Recipe Details */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Recipe Details</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prep Time (minutes) *
                </label>
                <input
                  type="number"
                  value={formData.prepTime}
                  onChange={(e) => handleInputChange('prepTime', parseInt(e.target.value) || 0)}
                  className={`w-full input-field ${errors.prepTime ? 'border-red-300' : ''}`}
                  min="0"
                  title="Preparation time in minutes"
                />
                {errors.prepTime && <p className="text-red-600 text-sm mt-1">{errors.prepTime}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cook Time (minutes) *
                </label>
                <input
                  type="number"
                  value={formData.cookTime}
                  onChange={(e) => handleInputChange('cookTime', parseInt(e.target.value) || 0)}
                  className={`w-full input-field ${errors.cookTime ? 'border-red-300' : ''}`}
                  min="0"
                  title="Cooking time in minutes"
                />
                {errors.cookTime && <p className="text-red-600 text-sm mt-1">{errors.cookTime}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Servings *
                </label>
                <input
                  type="number"
                  value={formData.servings}
                  onChange={(e) => handleInputChange('servings', parseInt(e.target.value) || 1)}
                  className={`w-full input-field ${errors.servings ? 'border-red-300' : ''}`}
                  min="1"
                  title="Number of servings"
                />
                {errors.servings && <p className="text-red-600 text-sm mt-1">{errors.servings}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Difficulty *
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => handleInputChange('difficulty', e.target.value as 'Easy' | 'Medium' | 'Hard')}
                  className="w-full input-field"
                  title="Select difficulty level"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          {/* Image Upload */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Recipe Image</h2>
            
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">
                  {formData.image ? formData.image.name : 'Click to upload recipe image'}
                </p>
                <p className="text-sm text-gray-500">PNG, JPG, GIF up to 10MB</p>
              </label>
            </div>
            
            {formData.image && (
              <div className="mt-4">
                <img 
                  src={URL.createObjectURL(formData.image)} 
                  alt="Preview"
                  className="w-32 h-32 object-cover rounded-lg"
                />
              </div>
            )}
          </div>

          {/* Ingredients */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Ingredients</h2>
              <button
                type="button"
                onClick={addIngredient}
                className="flex items-center space-x-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Ingredient</span>
              </button>
            </div>

            <div className="space-y-4">
              {formData.ingredients.map((ingredient, index) => (
                <div key={index} className="grid grid-cols-12 gap-4 items-end">
                  <div className="col-span-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ingredient Name
                    </label>
                    <input
                      type="text"
                      value={ingredient.name}
                      onChange={(e) => handleIngredientChange(index, 'name', e.target.value)}
                      className="w-full input-field"
                      placeholder="e.g., Tomatoes"
                      title="Ingredient name"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Amount
                    </label>
                    <input
                      type="text"
                      value={ingredient.amount}
                      onChange={(e) => handleIngredientChange(index, 'amount', e.target.value)}
                      className="w-full input-field"
                      placeholder="e.g., 2"
                      title="Ingredient amount"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unit
                    </label>
                    <input
                      type="text"
                      value={ingredient.unit || ''}
                      onChange={(e) => handleIngredientChange(index, 'unit', e.target.value)}
                      className="w-full input-field"
                      placeholder="e.g., cups, tbsp"
                      title="Ingredient unit"
                    />
                  </div>
                  <div className="col-span-2">
                    {formData.ingredients.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeIngredient(index)}
                        className="w-full p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remove ingredient"
                      >
                        <X className="w-5 h-5 mx-auto" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {errors.ingredients && <p className="text-red-600 text-sm mt-2">{errors.ingredients}</p>}
          </div>

          {/* Instructions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Instructions</h2>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Step-by-step Instructions *
              </label>
              <textarea
                value={formData.instructions}
                onChange={(e) => handleInputChange('instructions', e.target.value)}
                className={`w-full input-field ${errors.instructions ? 'border-red-300' : ''}`}
                rows={8}
                placeholder="Enter detailed step-by-step instructions for preparing your recipe..."
                title="Recipe instructions"
              />
              {errors.instructions && <p className="text-red-600 text-sm mt-1">{errors.instructions}</p>}
            </div>
          </div>

          {/* Nutritional Information */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Nutritional Information (per serving)</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Calories
                </label>
                <input
                  type="number"
                  value={formData.nutrition.calories || ''}
                  onChange={(e) => handleNutritionChange('calories', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Calories per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Protein (g)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.protein || ''}
                  onChange={(e) => handleNutritionChange('protein', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Protein in grams per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.carbohydrates || ''}
                  onChange={(e) => handleNutritionChange('carbohydrates', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Carbohydrates in grams per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fat (g)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.fat || ''}
                  onChange={(e) => handleNutritionChange('fat', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Fat in grams per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fiber (g)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.fiber || ''}
                  onChange={(e) => handleNutritionChange('fiber', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Fiber in grams per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sugar (g)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.sugar || ''}
                  onChange={(e) => handleNutritionChange('sugar', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Sugar in grams per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sodium (mg)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.sodium || ''}
                  onChange={(e) => handleNutritionChange('sodium', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Sodium in milligrams per serving"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cholesterol (mg)
                </label>
                <input
                  type="number"
                  value={formData.nutrition.cholesterol || ''}
                  onChange={(e) => handleNutritionChange('cholesterol', parseInt(e.target.value) || 0)}
                  className="w-full input-field"
                  min="0"
                  title="Cholesterol in milligrams per serving"
                />
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Tags</h2>
            
            <div className="space-y-4">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  className="flex-1 input-field"
                  placeholder="Add a tag (e.g., vegetarian, gluten-free)"
                  title="Add recipe tag"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  Add
                </button>
              </div>
              
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="flex items-center space-x-2 px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="text-primary-600 hover:text-primary-800"
                        title={`Remove tag: ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRecipe;