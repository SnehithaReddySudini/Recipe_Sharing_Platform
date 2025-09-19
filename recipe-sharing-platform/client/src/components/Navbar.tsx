import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Heart, User, LogOut, Menu, X, MessageCircle, Calendar, ShoppingCart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Messaging from './Messaging';

const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMessaging, setShowMessaging] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMobileMenuOpen(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">🍳</span>
            </div>
            <span className="text-xl font-bold text-gray-900 hidden sm:block">
              RecipeShare
            </span>
          </Link>

          {/* Search Bar - Desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search recipes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </form>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <Link
                  to="/create-recipe"
                  className="flex items-center space-x-1 text-primary-600 hover:text-primary-700 font-medium"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Recipe</span>
                </Link>
                
                <Link
                  to="/saved"
                  className="flex items-center space-x-1 text-gray-600 hover:text-gray-700"
                >
                  <Heart className="w-4 h-4" />
                  <span>Saved</span>
                </Link>

                <button
                  onClick={() => setShowMessaging(true)}
                  className="flex items-center space-x-1 text-gray-600 hover:text-gray-700"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Messages</span>
                </button>

                <Link
                  to="/search"
                  className="flex items-center space-x-1 text-gray-600 hover:text-gray-700"
                >
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </Link>

                <Link
                  to="/meal-planning"
                  className="flex items-center space-x-1 text-gray-600 hover:text-gray-700"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Meal Planning</span>
                </Link>

                <Link
                  to="/shopping-list"
                  className="flex items-center space-x-1 text-gray-600 hover:text-gray-700"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Shopping List</span>
                </Link>

                <div className="relative group">
                  <button className="flex items-center space-x-1 text-gray-600 hover:text-gray-700">
                    <User className="w-4 h-4" />
                    <span>{user?.username}</span>
                  </button>
                  
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                    <Link
                      to="/profile"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Profile
                    </Link>
                    <Link
                      to="/preferences"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Preferences
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <LogOut className="w-4 h-4 inline mr-2" />
                      Logout
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  to="/login"
                  className="text-gray-600 hover:text-gray-700 font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-700 hover:bg-gray-100"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4">
            {/* Mobile Search */}
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search recipes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </form>

            {isAuthenticated ? (
              <div className="space-y-2">
                <Link
                  to="/create-recipe"
                  className="flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-medium py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Recipe</span>
                </Link>
                
                <Link
                  to="/saved"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Heart className="w-4 h-4" />
                  <span>Saved Recipes</span>
                </Link>

                <button
                  onClick={() => {
                    setShowMessaging(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Messages</span>
                </button>
                
                <Link
                  to="/search"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Search className="w-4 h-4" />
                  <span>Advanced Search</span>
                </Link>

                <Link
                  to="/meal-planning"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Calendar className="w-4 h-4" />
                  <span>Meal Planning</span>
                </Link>

                <Link
                  to="/shopping-list"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Shopping List</span>
                </Link>
                
                <Link
                  to="/profile"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <User className="w-4 h-4" />
                  <span>Profile</span>
                </Link>
                
                <Link
                  to="/preferences"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <User className="w-4 h-4" />
                  <span>Preferences</span>
                </Link>
                
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-700 py-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  to="/login"
                  className="block text-gray-600 hover:text-gray-700 font-medium py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="block btn-primary text-center py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Messaging Modal */}
      {showMessaging && (
        <Messaging
          onClose={() => setShowMessaging(false)}
        />
      )}
    </nav>
  );
};

export default Navbar;
