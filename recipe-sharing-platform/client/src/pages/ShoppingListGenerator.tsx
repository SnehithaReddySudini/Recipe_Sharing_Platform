import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, Check, Download, Share2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface ShoppingItem {
  id: string;
  name: string;
  amount: string;
  unit: string;
  category: string;
  checked: boolean;
  recipe_id?: number;
  recipe_title?: string;
}

interface Recipe {
  id: number;
  title: string;
  ingredients: Array<{
    name: string;
    amount: string;
    unit: string;
  }>;
}

const ShoppingListGenerator: React.FC = () => {
  const { user } = useAuth();
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipes, setSelectedRecipes] = useState<number[]>([]);
  const [newItem, setNewItem] = useState({ name: '', amount: '', unit: '', category: 'Other' });
  const [isLoading, setIsLoading] = useState(false);

  const categories = [
    'Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Pantry', 'Frozen', 'Bakery', 'Other'
  ];

  useEffect(() => {
    fetchRecipes();
    fetchShoppingList();
  }, []);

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

  const fetchShoppingList = async () => {
    if (!user) return;
    
    try {
      const response = await fetch('/api/shopping-list');
      if (response.ok) {
        const data = await response.json();
        setShoppingList(data);
      }
    } catch (error) {
      console.error('Error fetching shopping list:', error);
    }
  };

  const addRecipeToShoppingList = async () => {
    if (selectedRecipes.length === 0) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/shopping-list/add-recipes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ recipeIds: selectedRecipes }),
      });

      if (response.ok) {
        fetchShoppingList();
        setSelectedRecipes([]);
      }
    } catch (error) {
      console.error('Error adding recipes to shopping list:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addCustomItem = async () => {
    if (!newItem.name.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/shopping-list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newItem),
      });

      if (response.ok) {
        setNewItem({ name: '', amount: '', unit: '', category: 'Other' });
        fetchShoppingList();
      }
    } catch (error) {
      console.error('Error adding custom item:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleItemChecked = async (itemId: string) => {
    try {
      const response = await fetch(`/api/shopping-list/${itemId}/toggle`, {
        method: 'PATCH',
      });

      if (response.ok) {
        fetchShoppingList();
      }
    } catch (error) {
      console.error('Error toggling item:', error);
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const response = await fetch(`/api/shopping-list/${itemId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchShoppingList();
      }
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const clearCompletedItems = async () => {
    try {
      const response = await fetch('/api/shopping-list/clear-completed', {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchShoppingList();
      }
    } catch (error) {
      console.error('Error clearing completed items:', error);
    }
  };

  const exportShoppingList = () => {
    const groupedItems = shoppingList.reduce((acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = [];
      }
      acc[item.category].push(item);
      return acc;
    }, {} as Record<string, ShoppingItem[]>);

    let exportText = 'Shopping List\n';
    exportText += '='.repeat(20) + '\n\n';

    Object.entries(groupedItems).forEach(([category, items]) => {
      exportText += `${category.toUpperCase()}\n`;
      exportText += '-'.repeat(category.length) + '\n';
      
      items.forEach(item => {
        const status = item.checked ? '✓ ' : '○ ';
        exportText += `${status}${item.name}`;
        if (item.amount) {
          exportText += ` - ${item.amount}`;
          if (item.unit) {
            exportText += ` ${item.unit}`;
          }
        }
        exportText += '\n';
      });
      exportText += '\n';
    });

    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shopping-list.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareShoppingList = async () => {
    if (navigator.share) {
      const text = shoppingList
        .map(item => `${item.checked ? '✓' : '○'} ${item.name}${item.amount ? ` - ${item.amount} ${item.unit}` : ''}`)
        .join('\n');
      
      await navigator.share({
        title: 'My Shopping List',
        text: text,
      });
    } else {
      // Fallback: copy to clipboard
      const text = shoppingList
        .map(item => `${item.checked ? '✓' : '○'} ${item.name}${item.amount ? ` - ${item.amount} ${item.unit}` : ''}`)
        .join('\n');
      
      navigator.clipboard.writeText(text);
      alert('Shopping list copied to clipboard!');
    }
  };

  const groupedItems = shoppingList.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, ShoppingItem[]>);

  const completedCount = shoppingList.filter(item => item.checked).length;
  const totalCount = shoppingList.length;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ShoppingCart className="text-green-600" size={28} />
            Shopping List Generator
          </h1>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              {completedCount}/{totalCount} completed
            </div>
            <div className="w-32 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Add Recipes Section */}
        <div className="bg-blue-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">Add Recipes to Shopping List</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
            {recipes.map(recipe => (
              <label key={recipe.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedRecipes.includes(recipe.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedRecipes([...selectedRecipes, recipe.id]);
                    } else {
                      setSelectedRecipes(selectedRecipes.filter(id => id !== recipe.id));
                    }
                  }}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">{recipe.title}</span>
              </label>
            ))}
          </div>
          <button
            onClick={addRecipeToShoppingList}
            disabled={selectedRecipes.length === 0 || isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
          >
            {isLoading ? 'Adding...' : `Add ${selectedRecipes.length} Recipe${selectedRecipes.length !== 1 ? 's' : ''}`}
          </button>
        </div>

        {/* Add Custom Item */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">Add Custom Item</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Item name"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              className="p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Amount"
              value={newItem.amount}
              onChange={(e) => setNewItem({ ...newItem, amount: e.target.value })}
              className="p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Unit"
              value={newItem.unit}
              onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
              className="p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              className="p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <button
            onClick={addCustomItem}
            disabled={!newItem.name.trim() || isLoading}
            className="mt-3 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
          >
            {isLoading ? 'Adding...' : 'Add Item'}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={exportShoppingList}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            <Download size={16} />
            Export
          </button>
          <button
            onClick={shareShoppingList}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Share2 size={16} />
            Share
          </button>
          <button
            onClick={clearCompletedItems}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Trash2 size={16} />
            Clear Completed
          </button>
        </div>
      </div>

      {/* Shopping List */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-xl font-semibold text-gray-800 mb-6">Shopping List</h3>
        
        {Object.keys(groupedItems).length === 0 ? (
          <div className="text-center py-12">
            <ShoppingCart className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Your shopping list is empty</h3>
            <p className="text-gray-500">Add recipes or custom items to get started!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedItems).map(([category, items]) => (
              <div key={category}>
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  {category}
                </h4>
                <div className="space-y-2">
                  {items.map(item => (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                        item.checked ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <button
                        onClick={() => toggleItemChecked(item.id)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                          item.checked
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'border-gray-300 hover:border-green-500'
                        }`}
                      >
                        {item.checked && <Check size={12} />}
                      </button>
                      
                      <div className="flex-1">
                        <span className={`font-medium ${item.checked ? 'line-through text-gray-500' : 'text-gray-800'}`}>
                          {item.name}
                        </span>
                        {item.amount && (
                          <span className={`ml-2 text-sm ${item.checked ? 'text-gray-400' : 'text-gray-600'}`}>
                            - {item.amount} {item.unit}
                          </span>
                        )}
                        {item.recipe_title && (
                          <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                            {item.recipe_title}
                          </span>
                        )}
                      </div>
                      
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShoppingListGenerator;
