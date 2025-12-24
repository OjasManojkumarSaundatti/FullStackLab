import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import Layout from '../components/Layout';
import '../styles.css';

const SettingsPage = () => {
    const { user, updateUser } = useAuth();
    
    // --- STATE MANAGEMENT ---
    const [activeTab, setActiveTab] = useState('account'); // 'account', 'security', 'preferences'
    const [message, setMessage] = useState({ text: '', type: '' });

    // 1. Account State
    const [isEditingEmail, setIsEditingEmail] = useState(false);
    const [newEmail, setNewEmail] = useState(user?.email || '');

    // 2. Security State
    const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });

    // 3. Preferences State
    const [preferences, setPreferences] = useState({
        currency: 'USD',
        theme: 'light',
        notifications: true
    });

    // --- FETCH PREFERENCES ON LOAD ---
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/settings', {
                    headers: { 'x-auth-token': user.token }
                });
                if (response.ok) {
                    const data = await response.json();
                    setPreferences({
                        currency: data.currency || 'USD',
                        theme: data.theme || 'light',
                        notifications: data.notifications !== undefined ? data.notifications : true
                    });
                }
            } catch (err) {
                console.error("Failed to load settings", err);
            }
        };
        if (user?.token) fetchSettings();
    }, [user]);

    // --- HANDLERS ---
    const handleUpdateEmail = async (e) => {
        e.preventDefault();
        setMessage({ text: '', type: '' });

        try {
            const response = await fetch('http://localhost:5000/api/users/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': user.token,
                },
                body: JSON.stringify({ email: newEmail }),
            });

            const data = await response.json();

            if (response.ok) {
                updateUser({ email: data.email });
                setIsEditingEmail(false);
                setMessage({ text: 'Email updated successfully!', type: 'success' });
            } else {
                setMessage({ text: data.msg || 'Failed to update email', type: 'error' });
            }
        } catch (error) {
            setMessage({ text: 'An error occurred. Please try again.', type: 'error' });
        }
    };

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        setMessage({ text: '', type: '' });

        if (passwords.new !== passwords.confirm) {
            setMessage({ text: 'New passwords do not match.', type: 'error' });
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/users/password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': user.token,
                },
                body: JSON.stringify({ 
                    currentPassword: passwords.current, 
                    newPassword: passwords.new 
                }),
            });

            const data = await response.json();

            if (response.ok) {
                setPasswords({ current: '', new: '', confirm: '' });
                setMessage({ text: 'Password updated successfully!', type: 'success' });
            } else {
                setMessage({ text: data.msg || 'Failed to update password', type: 'error' });
            }
        } catch (error) {
            setMessage({ text: 'An error occurred.', type: 'error' });
        }
    };

    const handleUpdatePreferences = async (e) => {
        e.preventDefault();
        setMessage({ text: '', type: '' });

        try {
            const response = await fetch('http://localhost:5000/api/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': user.token,
                },
                body: JSON.stringify(preferences),
            });

            if (response.ok) {
                setMessage({ text: 'Preferences saved!', type: 'success' });
            } else {
                setMessage({ text: 'Failed to save preferences', type: 'error' });
            }
        } catch (error) {
            setMessage({ text: 'An error occurred.', type: 'error' });
        }
    };

    return (
        <Layout>
            <div className="container" style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#333' }}>Settings</h1>

                {/* Navigation Tabs */}
                <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', marginBottom: '20px' }}>
                    {['account', 'security', 'preferences'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => { setActiveTab(tab); setMessage({ text: '', type: '' }); }}
                            style={{
                                padding: '10px 20px',
                                borderBottom: activeTab === tab ? '2px solid var(--primary-color)' : 'none',
                                color: activeTab === tab ? 'var(--primary-color)' : '#6b7280',
                                fontWeight: activeTab === tab ? 'bold' : 'normal',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                textTransform: 'capitalize',
                                fontSize: '1rem'
                            }}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                    
                    {/* --- ACCOUNT TAB --- */}
                    {activeTab === 'account' && (
                        <>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>Account Information</h2>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <p style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Name</p>
                                <p style={{ fontSize: '1.125rem', color: '#111827' }}>{user?.username}</p>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <p style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Current Email</p>
                                <p style={{ fontSize: '1.125rem', color: '#111827' }}>{user?.email}</p>
                            </div>

                            {!isEditingEmail ? (
                                <button onClick={() => setIsEditingEmail(true)} className="btn-primary">Edit Email</button>
                            ) : (
                                <div style={{ backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #e5e7eb', marginTop: '1rem' }}>
                                    <form onSubmit={handleUpdateEmail}>
                                        <label style={{ display: 'block', color: '#374151', fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>New Email Address</label>
                                        <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', marginBottom: '1rem' }} required />
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <button type="submit" className="btn-primary">Save</button>
                                            <button type="button" onClick={() => setIsEditingEmail(false)} className="btn-secondary">Cancel</button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </>
                    )}

                    {/* --- SECURITY TAB --- */}
                    {activeTab === 'security' && (
                        <>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>Change Password</h2>
                            <form onSubmit={handleUpdatePassword}>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Current Password</label>
                                    <input type="password" value={passwords.current} onChange={(e) => setPasswords({...passwords, current: e.target.value})} style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }} required />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>New Password</label>
                                    <input type="password" value={passwords.new} onChange={(e) => setPasswords({...passwords, new: e.target.value})} style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }} required minLength="6" />
                                </div>
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Confirm New Password</label>
                                    <input type="password" value={passwords.confirm} onChange={(e) => setPasswords({...passwords, confirm: e.target.value})} style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }} required minLength="6" />
                                </div>
                                <button type="submit" className="btn-primary">Update Password</button>
                            </form>
                        </>
                    )}

                    {/* --- PREFERENCES TAB --- */}
                    {activeTab === 'preferences' && (
                        <>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>App Preferences</h2>
                            <form onSubmit={handleUpdatePreferences}>
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Preferred Currency</label>
                                    <select 
                                        value={preferences.currency} 
                                        onChange={(e) => setPreferences({...preferences, currency: e.target.value})}
                                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                                    >
                                        <option value="USD">USD ($)</option>
                                        <option value="EUR">EUR (€)</option>
                                        <option value="INR">INR (₹)</option>
                                        <option value="GBP">GBP (£)</option>
                                        <option value="JPY">JPY (¥)</option>
                                    </select>
                                </div>

                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Theme</label>
                                    <select 
                                        value={preferences.theme} 
                                        onChange={(e) => setPreferences({...preferences, theme: e.target.value})}
                                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                                    >
                                        <option value="light">Light Mode</option>
                                        <option value="dark">Dark Mode</option>
                                    </select>
                                </div>

                                <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={preferences.notifications} 
                                        onChange={(e) => setPreferences({...preferences, notifications: e.target.checked})}
                                        style={{ marginRight: '10px', width: '20px', height: '20px' }}
                                    />
                                    <label style={{ fontWeight: 'bold' }}>Enable Email Notifications</label>
                                </div>

                                <button type="submit" className="btn-primary">Save Preferences</button>
                            </form>
                        </>
                    )}

                    {message.text && <p style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: '0.375rem', backgroundColor: message.type === 'success' ? '#d1fae5' : '#fee2e2', color: message.type === 'success' ? '#065f46' : '#b91c1c' }}>{message.text}</p>}
                </div>
            </div>
        </Layout>
    );
};

export default SettingsPage;