import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout'; // Correct Import
import '../styles.css'; 
import { useAuth } from '../AuthContext';

const AdminDashboardPage = () => {
    const { logout } = useAuth();
    
    return (
        // FIX: Changed <AppLayout isAdmin={true}> to <Layout>
        <Layout> 
            <div className="dashboard-header">
                <h1 style={{ color: 'var(--admin-color)' }}>Admin Dashboard</h1>
                <div className="profile-section">
                    <Link to="/login" onClick={logout} style={{ color: 'var(--admin-color)' }}>
                        <i className="fas fa-sign-out-alt"></i> Logout
                    </Link>
                </div>
            </div>
            
            <div className="report-section" style={{ minHeight: '300px', marginBottom: '30px' }}>
                <h2>System Overview</h2>
                <div className="stats-grid">
                    <div className="stat-card" style={{borderLeftColor: 'var(--admin-color)'}}>
                        <h3>Total Active Users</h3>
                        <div className="value">1,450</div>
                    </div>
                    <div className="stat-card" style={{borderLeftColor: 'var(--admin-color)'}}>
                        <h3>Pending Bug Reports</h3>
                        <div className="value">12</div>
                    </div>
                    <div className="stat-card" style={{borderLeftColor: 'var(--admin-color)'}}>
                        <h3>Database Health</h3>
                        <div className="value" style={{color: 'var(--accent-color)'}}>99.9%</div>
                    </div>
                </div>
            </div>

            <div className="report-section">
                <h2>User Management Placeholder</h2>
                <div className="report-content">
                    [Admin tools like user suspension, database monitoring, and settings would go here.]
                </div>
            </div>
        </Layout>
    );
};

export default AdminDashboardPage;