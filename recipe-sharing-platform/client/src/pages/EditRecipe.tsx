import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const EditRecipe: React.FC = () => {
  const navigate = useNavigate();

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

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">✏️</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Edit Recipe</h1>
            <p className="text-gray-600 mb-8">
              Recipe editing functionality is coming soon!
            </p>
            
            <button
              onClick={() => navigate('/')}
              className="btn-primary"
            >
              Browse Recipes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditRecipe;
