import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext'; 
import '../../src/styles.css'; 

const LoginPage = () => {
    const [activeView, setActiveView] = useState('login'); 
    
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const navigate = useNavigate();
    const { login } = useAuth();

    const resetFormState = () => {
        setError('');
        setMessage('');
        setEmail('');
        setPassword('');
        setUsername('');
    };

    // --- 1. HANDLE LOGIN ---
    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        resetFormState();

        try {
            const response = await fetch('http://localhost:5000/api/users/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                login({ 
                    token: data.token, 
                    username: data.username || data.name, 
                    email: data.email, 
                    role: data.role 
                });

                if (data.role === 'admin') {
                    navigate('/admin/dashboard');
                } else {
                    navigate('/dashboard');
                }
            } else {
                setError(data.msg || 'Login failed. Please check credentials.');
            }
        } catch (err) {
            console.error('Network or Server Error:', err);
            setError('Could not connect to the API server.');
        }
    };


    // --- 2. HANDLE REGISTRATION ---
    const handleRegisterSubmit = async (e) => {
        e.preventDefault();
        resetFormState();
        
        if (password.length < 6) { 
             setError('Password must be at least 6 characters.');
             return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/users/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                setMessage('Registration successful! Please log in now.');
                setActiveView('login'); 
            } else {
                setError(data.msg || 'Registration failed. Check if email/username is taken.');
            }
        } catch (err) {
            console.error('Network or Server Error:', err);
            setError('Could not connect to the API server.');
        }
    };


    // --- 3. HANDLE PASSWORD RESET (Forgot Password) ---
    const handleResetSubmit = async (e) => {
        e.preventDefault();
        resetFormState();
        
        if (!email) {
            setError('Please enter your email address.');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/users/forgotpassword', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            const data = await response.json();

            // Set generic success message for security, regardless of API response status
            setMessage(data.msg || 'If a user exists, a password reset link has been sent.');
            setActiveView('login'); 
            
        } catch (err) {
             console.error('Network Error:', err);
             setError('Could not connect to the API server.');
        }
    };


    // --- RENDER FORM LOGIC ---
    const renderForm = () => {
        if (activeView === 'register') {
            return (
                <form onSubmit={handleRegisterSubmit} className="login-form">
                    <h3>Create New Account</h3>
                    
                    <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
                    <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    <button type="submit" className="login-button">SIGN UP</button>
                    <div className="links">
                        <a href="#" onClick={() => { resetFormState(); setActiveView('login'); }}>Back to Login</a>
                    </div>
                </form>
            );
        }

        if (activeView === 'reset') {
            return (
                <form onSubmit={handleResetSubmit} className="login-form">
                    <h3>Reset Password</h3>
                    <p style={{fontSize: '0.9em', color: '#6c757d', marginBottom: '15px'}}>
                        Enter your email address to initiate the reset process.
                    </p>
                    <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <button type="submit" className="login-button">SEND RESET LINK</button>
                    <div className="links">
                        <a href="#" onClick={() => { resetFormState(); setActiveView('login'); }}>Back to Login</a>
                    </div>
                </form>
            );
        }

        // Default: Login View
        return (
            <form onSubmit={handleLoginSubmit} className="login-form">
                <h3>Account Login</h3>
                <input type="text" placeholder="Email or Username" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="submit" className="login-button">LOG IN SECURELY</button>
                <div className="links">
                    <a href="#" onClick={() => { resetFormState(); setActiveView('reset'); }}>Forgot Password?</a>
                    <span className="separator">|</span>
                    <a href="#" onClick={() => { resetFormState(); setActiveView('register'); }}>Create Account</a>
                </div>
            </form>
        );
    };


    return (
        <>
            <div className="background-overlay"></div>
            <div className="login-container">
                <div className="login-card">

                    <div className="logo-section">
                        <div className="logo">FINANCE<span className="logo-dot">.ai</span></div>
                        <div className="tagline">Intelligent Financial Management</div>
                    </div>

                    <div className="content-wrapper">
                        <div className="motto-section">
                            <i className="fas fa-chart-line fa-5x"></i>
                            <div className="motto-text">Unlock Your Financial Potential</div>
                            <p>Protected by top-notch security features, including encryption and multi-factor authentication.</p>
                        </div>

                        <div className="form-and-features-section">
                            {error && <p style={{ color: '#dc3545', marginBottom: '15px', fontWeight: 'bold' }}>{error}</p>}
                            {message && <p style={{ color: '#28a745', marginBottom: '15px', fontWeight: 'bold' }}>{message}</p>}
                            
                            {renderForm()}

                            <div className="feature-list">
                                <ul>
                                    <li>Transactions are automatically categorized (e.g., "Food & Drink") for easy expense tracking.</li>
                                    <li>Adaptive Budgeting and Goal Tracking.</li>
                                    <li>AI-Driven Optimization for lower costs.</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="biometric-login">
                        <i className="fas fa-fingerprint"></i>
                        <span>Use Biometrics to Login</span>
                    </div>

                </div>
            </div>
        </>
    );
};

export default LoginPage;