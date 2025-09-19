import React, { useState, useEffect } from 'react';
import { Save, ChefHat, Clock, Heart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface UserPreferences {
  dietaryRestrictions: string[];
  favoriteCuisines: string[];
  skillLevel: string;
  cookingTime: string;
}

const UserPreferences: React.FC = () => {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>({
    dietaryRestrictions: [],
    favoriteCuisines: [],
    skillLevel: 'intermediate',
    cookingTime: 'medium'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const dietaryOptions = [
    'Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo',
    'Low-Carb', 'Halal', 'Kosher', 'Nut-Free', 'Soy-Free', 'Sugar-Free'
  ];

  const cuisineOptions = [
    'Italian', 'Chinese', 'Mexican', 'Indian', 'Thai', 'Japanese', 'French',
    'Mediterranean', 'American', 'Korean', 'Vietnamese', 'Greek', 'Spanish', 'German'
  ];

  const skillLevels = [
    { value: 'beginner', label: 'Beginner', description: 'New to cooking' },
    { value: 'intermediate', label: 'Intermediate', description: 'Some cooking experience' },
    { value: 'advanced', label: 'Advanced', description: 'Experienced cook' }
  ];

  const cookingTimes = [
    { value: 'quick', label: 'Quick (15-30 min)', description: 'Fast meals' },
    { value: 'medium', label: 'Medium (30-60 min)', description: 'Regular cooking time' },
    { value: 'long', label: 'Long (60+ min)', description: 'No rush cooking' }
  ];

  useEffect(() => {
    if (user?.id) {
      fetchUserPreferences();
    }
  }, [user?.id]);

  const fetchUserPreferences = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/chat/preferences/${user?.id}`);
      if (response.ok) {
        const data = await response.json();
        setPreferences(data);
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async () => {
    if (!user?.id) return;
    
    setIsSaving(true);
    try {
      const response = await fetch(`/api/chat/preferences/${user.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      });

      if (response.ok) {
        alert('Preferences saved successfully!');
      } else {
        alert('Failed to save preferences');
      }
    } catch (error) {
      console.error('Error saving preferences:', error);
      alert('Error saving preferences');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleArrayItem = (array: string[], item: string, setter: (value: string[]) => void) => {
    if (array.includes(item)) {
      setter(array.filter(i => i !== item));
    } else {
      setter([...array, item]);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <ChefHat className="text-blue-600" size={28} />
          <h1 className="text-2xl font-bold text-gray-800">Cooking Preferences</h1>
        </div>
        
        <p className="text-gray-600 mb-8">
          Help our AI assistant recommend recipes that match your taste and cooking style!
        </p>

        {/* Dietary Restrictions */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="text-red-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Dietary Restrictions</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {dietaryOptions.map((option) => (
              <button
                key={option}
                onClick={() => toggleArrayItem(
                  preferences.dietaryRestrictions, 
                  option, 
                  (value) => setPreferences({...preferences, dietaryRestrictions: value})
                )}
                className={`p-2 rounded-lg text-sm font-medium transition-colors ${
                  preferences.dietaryRestrictions.includes(option)
                    ? 'bg-red-100 text-red-700 border-2 border-red-300'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {/* Favorite Cuisines */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <ChefHat className="text-orange-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Favorite Cuisines</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {cuisineOptions.map((cuisine) => (
              <button
                key={cuisine}
                onClick={() => toggleArrayItem(
                  preferences.favoriteCuisines, 
                  cuisine, 
                  (value) => setPreferences({...preferences, favoriteCuisines: value})
                )}
                className={`p-2 rounded-lg text-sm font-medium transition-colors ${
                  preferences.favoriteCuisines.includes(cuisine)
                    ? 'bg-orange-100 text-orange-700 border-2 border-orange-300'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cuisine}
              </button>
            ))}
          </div>
        </div>

        {/* Skill Level */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <ChefHat className="text-green-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Cooking Skill Level</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {skillLevels.map((level) => (
              <button
                key={level.value}
                onClick={() => setPreferences({...preferences, skillLevel: level.value})}
                className={`p-4 rounded-lg text-left transition-colors ${
                  preferences.skillLevel === level.value
                    ? 'bg-green-100 text-green-700 border-2 border-green-300'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <div className="font-medium">{level.label}</div>
                <div className="text-sm text-gray-600">{level.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Cooking Time Preference */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="text-blue-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Preferred Cooking Time</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {cookingTimes.map((time) => (
              <button
                key={time.value}
                onClick={() => setPreferences({...preferences, cookingTime: time.value})}
                className={`p-4 rounded-lg text-left transition-colors ${
                  preferences.cookingTime === time.value
                    ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <div className="font-medium">{time.label}</div>
                <div className="text-sm text-gray-600">{time.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={savePreferences}
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <Save size={20} />
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserPreferences;
