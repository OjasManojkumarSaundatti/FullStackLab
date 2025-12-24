import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Import all Page Components
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import BudgetingPage from './pages/BudgetingPage';
import GoalTrackingPage from './pages/GoalTrackingPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SettingsPage from './pages/SettingsPage';

function App() {
  const { isAuthenticated, isAdmin } = useAuth();

  // Component to restrict access to authenticated users
  const ProtectedRoute = ({ element }) => {
    // If not authenticated, redirect to the login page
    return isAuthenticated ? element : <Navigate to="/login" />;
  };
  
  // Component to restrict access to admin users
  const AdminRoute = ({ element }) => {
    // If not admin, redirect to the regular user dashboard
    return isAdmin ? element : <Navigate to="/dashboard" />;
  };

  return (
    <Router>
      <Routes>
        
        {/* ==================================== */}
        {/* 1. Public Routes             */}
        {/* ==================================== */}
        <Route path="/login" element={<LoginPage />} />

        {/* Route for handling the password reset link (contains the token) */}
        <Route 
          path="/reset-password/:token" 
          element={<ResetPasswordPage />} 
        /> 

        {/* ==================================== */}
        {/* 2. Admin Routes              */}
        {/* ==================================== */}
        <Route 
          path="/admin/dashboard" 
          element={<AdminRoute element={<AdminDashboardPage />} />} 
        /> 

        {/* ==================================== */}
        {/* 3. User Protected Routes     */}
        {/* ==================================== */}
        <Route 
          path="/dashboard" 
          element={<ProtectedRoute element={<DashboardPage />} />} 
        />
        <Route 
          path="/transactions" 
          element={<ProtectedRoute element={<TransactionsPage />} />} 
        />
        <Route 
          path="/budgeting" 
          element={<ProtectedRoute element={<BudgetingPage />} />} 
        />
        <Route 
          path="/goals" 
          element={<ProtectedRoute element={<GoalTrackingPage />} />} 
        />

        <Route 
          path="/settings" 
          element={<ProtectedRoute element={<SettingsPage />} />} 
        />
        
        {/* ==================================== */}
        {/* 4. Default Route             */}
        {/* ==================================== */}
        {/* Checks authentication state and directs to dashboard or login */}
        <Route 
          path="/" 
          element={isAuthenticated ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} 
        />

        
      </Routes>
    </Router>
  );
}

export default App;