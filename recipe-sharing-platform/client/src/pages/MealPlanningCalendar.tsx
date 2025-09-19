import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, ChefHat, Clock, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface MealPlan {
  id: number;
  user_id: number;
  recipe_id: number;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  recipe_title: string;
  recipe_image?: string;
  prep_time: number;
  cook_time: number;
  servings: number;
}

interface Recipe {
  id: number;
  title: string;
  image_url?: string;
  prep_time: number;
  cook_time: number;
  servings: number;
}

const MealPlanningCalendar: React.FC = () => {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedMealType, setSelectedMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
  const [isLoading, setIsLoading] = useState(false);

  const mealTypes = [
    { key: 'breakfast', label: 'Breakfast', icon: '🌅' },
    { key: 'lunch', label: 'Lunch', icon: '☀️' },
    { key: 'dinner', label: 'Dinner', icon: '🌙' },
    { key: 'snack', label: 'Snack', icon: '🍎' }
  ];

  useEffect(() => {
    fetchMealPlans();
    fetchRecipes();
  }, [currentDate]);

  const fetchMealPlans = async () => {
    if (!user) return;
    
    try {
      const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      
      const response = await fetch(
        `/api/meal-plans?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
      );
      
      if (response.ok) {
        const data = await response.json();
        setMealPlans(data);
      }
    } catch (error) {
      console.error('Error fetching meal plans:', error);
    }
  };

  const fetchRecipes = async () => {
    try {
      const response = await fetch('/api/recipes');
      if (response.ok) {
        const data = await response.json();
        setRecipes(data);
      }
    } catch (error) {
      console.error('Error fetching recipes:', error);
    }
  };

  const addMealPlan = async (recipeId: number) => {
    if (!user || !selectedDate) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/meal-plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipe_id: recipeId,
          date: selectedDate,
          meal_type: selectedMealType
        }),
      });

      if (response.ok) {
        fetchMealPlans();
        setShowRecipeModal(false);
      }
    } catch (error) {
      console.error('Error adding meal plan:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const removeMealPlan = async (mealPlanId: number) => {
    try {
      const response = await fetch(`/api/meal-plans/${mealPlanId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchMealPlans();
      }
    } catch (error) {
      console.error('Error removing meal plan:', error);
    }
  };

  const getMealPlansForDate = (date: string) => {
    return mealPlans.filter(plan => plan.date === date);
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  };

  const formatDate = (day: number) => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const handleDateClick = (day: number) => {
    const dateString = formatDate(day);
    setSelectedDate(dateString);
    setShowRecipeModal(true);
  };

  const getMealPlanSummary = () => {
    const totalPlans = mealPlans.length;
    const breakfastCount = mealPlans.filter(p => p.meal_type === 'breakfast').length;
    const lunchCount = mealPlans.filter(p => p.meal_type === 'lunch').length;
    const dinnerCount = mealPlans.filter(p => p.meal_type === 'dinner').length;
    const snackCount = mealPlans.filter(p => p.meal_type === 'snack').length;

    return { totalPlans, breakfastCount, lunchCount, dinnerCount, snackCount };
  };

  const summary = getMealPlanSummary();

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="text-blue-600" size={28} />
            Meal Planning Calendar
          </h1>
          <div className="text-sm text-gray-600">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{summary.totalPlans}</div>
            <div className="text-sm text-gray-600">Total Meals</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{summary.breakfastCount}</div>
            <div className="text-sm text-gray-600">Breakfast</div>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{summary.lunchCount}</div>
            <div className="text-sm text-gray-600">Lunch</div>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{summary.dinnerCount}</div>
            <div className="text-sm text-gray-600">Dinner</div>
          </div>
          <div className="bg-green-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{summary.snackCount}</div>
            <div className="text-sm text-gray-600">Snacks</div>
          </div>
        </div>

        {/* Calendar Navigation */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigateMonth('prev')}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            ← Previous
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Today
          </button>
          <button
            onClick={() => navigateMonth('next')}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            Next →
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="grid grid-cols-7 gap-2 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center font-medium text-gray-600 py-2">
                {day}
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-2">
            {getDaysInMonth().map((day, index) => {
              if (day === null) {
                return <div key={index} className="h-20"></div>;
              }
              
              const dateString = formatDate(day);
              const dayMealPlans = getMealPlansForDate(dateString);
              const isToday = dateString === new Date().toISOString().split('T')[0];
              
              return (
                <div
                  key={day}
                  className={`h-20 border rounded-lg p-2 cursor-pointer hover:bg-blue-50 transition-colors ${
                    isToday ? 'bg-blue-100 border-blue-300' : 'bg-white border-gray-200'
                  }`}
                  onClick={() => handleDateClick(day)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-medium ${isToday ? 'text-blue-800' : 'text-gray-700'}`}>
                      {day}
                    </span>
                    <Plus size={12} className="text-gray-400" />
                  </div>
                  
                  <div className="space-y-1">
                    {dayMealPlans.slice(0, 3).map(plan => (
                      <div
                        key={plan.id}
                        className="text-xs bg-gray-200 rounded px-1 py-0.5 truncate"
                        title={plan.recipe_title}
                      >
                        {mealTypes.find(m => m.key === plan.meal_type)?.icon} {plan.recipe_title}
                      </div>
                    ))}
                    {dayMealPlans.length > 3 && (
                      <div className="text-xs text-gray-500">
                        +{dayMealPlans.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recipe Selection Modal */}
      {showRecipeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Add Meal Plan for {new Date(selectedDate).toLocaleDateString()}
              </h3>
              <button
                onClick={() => setShowRecipeModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {/* Meal Type Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Meal Type</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {mealTypes.map(mealType => (
                  <button
                    key={mealType.key}
                    onClick={() => setSelectedMealType(mealType.key as any)}
                    className={`p-3 rounded-lg border transition-colors ${
                      selectedMealType === mealType.key
                        ? 'bg-blue-100 border-blue-300 text-blue-800'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="text-lg mb-1">{mealType.icon}</div>
                    <div className="text-sm font-medium">{mealType.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Recipe Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Recipe</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                {recipes.map(recipe => (
                  <div
                    key={recipe.id}
                    className="border rounded-lg p-3 hover:bg-gray-50 cursor-pointer"
                    onClick={() => addMealPlan(recipe.id)}
                  >
                    <div className="flex items-center gap-3">
                      {recipe.image_url && (
                        <img
                          src={recipe.image_url}
                          alt={recipe.title}
                          className="w-12 h-12 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800">{recipe.title}</h4>
                        <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                          <div className="flex items-center gap-1">
                            <Clock size={12} />
                            <span>{recipe.prep_time + recipe.cook_time} min</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Users size={12} />
                            <span>{recipe.servings} servings</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MealPlanningCalendar;
