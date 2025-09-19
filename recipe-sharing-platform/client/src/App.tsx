import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import RecipeDetail from './pages/RecipeDetail'
import CreateRecipe from './pages/CreateRecipe'
import EditRecipe from './pages/EditRecipe'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import UserProfile from './pages/UserProfile'
import SavedRecipes from './pages/SavedRecipes'
import UserPreferences from './pages/UserPreferences'
import AdvancedSearch from './pages/AdvancedSearch'
import MealPlanningCalendar from './pages/MealPlanningCalendar'
import ShoppingListGenerator from './pages/ShoppingListGenerator'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={
          <Layout>
            <Home />
          </Layout>
        } />
        <Route path="/recipes/:id" element={
          <Layout>
            <RecipeDetail />
          </Layout>
        } />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={
          <ProtectedRoute>
            <Layout>
              <Profile />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/saved" element={
          <ProtectedRoute>
            <Layout>
              <SavedRecipes />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/create-recipe" element={
          <ProtectedRoute>
            <Layout>
              <CreateRecipe />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/recipes/:id/edit" element={
          <ProtectedRoute>
            <Layout>
              <EditRecipe />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/profile/:userId" element={
          <Layout>
            <UserProfile />
          </Layout>
        } />
        <Route path="/preferences" element={
          <ProtectedRoute>
            <Layout>
              <UserPreferences />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/search" element={
          <Layout>
            <AdvancedSearch />
          </Layout>
        } />
        <Route path="/meal-planning" element={
          <ProtectedRoute>
            <Layout>
              <MealPlanningCalendar />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/shopping-list" element={
          <ProtectedRoute>
            <Layout>
              <ShoppingListGenerator />
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </AuthProvider>
  )
}

export default App
