import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext'; 
import '../styles.css'; 

// Renamed from AppLayout to Layout to fix Module Not Found errors
const Layout = ({ children }) => { 
  const { isAdmin, logout } = useAuth();

  // Conditional class for admin styling
  const sidebarClass = isAdmin ? "sidebar admin" : "sidebar";

  return (
    <div className="app-layout">
      
      {/* Sidebar Navigation */}
      <div className={sidebarClass}>
        <div className="logo">FINANCE<span className="logo-dot">.ai</span></div>
        <nav className="nav-menu">
            {isAdmin ? (
                <>
                    {/* Admin Links */}
                    <NavLink to="/admin/dashboard" className={({ isActive }) => isActive ? "active" : ""}>
                        <i className="fas fa-tachometer-alt"></i> Dashboard
                    </NavLink>
                    <a href="#" onClick={logout} style={{ color: 'white' }}>
                        <i className="fas fa-sign-out-alt"></i> Log Out
                    </a>
                </>
            ) : (
                <>
                    {/* User Links */}
                    <NavLink to="/dashboard" className={({ isActive }) => isActive ? "active" : ""}>
                        <i className="fas fa-home"></i> Dashboard
                    </NavLink>
                    {/* The new Transactions route */}
                    <NavLink to="/transactions" className={({ isActive }) => isActive ? "active" : ""}>
                        <i className="fas fa-chart-line"></i> Transactions
                    </NavLink>
                    <NavLink to="/budgeting" className={({ isActive }) => isActive ? "active" : ""}>
                        <i className="fas fa-wallet"></i> Budgeting
                    </NavLink>
                    <NavLink to="/goals" className={({ isActive }) => isActive ? "active" : ""}>
                        <i className="fas fa-bullseye"></i> Goal Tracking
                    </NavLink>
                    <a href="#" onClick={logout}>
                        <i className="fas fa-sign-out-alt"></i> Log Out
                    </a>
                </>
            )}
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        {children} {/* Renders the current page component (Dashboard, Transactions, etc.) */}
      </div>
    </div>
  );
};

export default Layout;