import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '../../src/styles.css';

const ResetPasswordPage = () => {
    // Get the token from the URL (from the email link)
    const { token } = useParams();
    const navigate = useNavigate();

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        try {
            const response = await fetch(`http://localhost:5000/api/users/resetpassword/${token}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ newPassword }), // Send the new password to the backend
            });

            const data = await response.json();

            if (response.ok) {
                setMessage(data.msg || 'Password successfully reset! Redirecting to login...');
                setTimeout(() => navigate('/login'), 3000);
            } else {
                setError(data.msg || 'Could not reset password. Token may be expired.');
            }
        } catch (err) {
            console.error('Network or Server Error:', err);
            setError('Could not connect to the API server.');
        }
    };

    return (
        <div className="login-container">
            <div className="login-card" style={{ maxWidth: '400px' }}>
                <div className="logo-section">
                    <div className="logo">FINANCE<span className="logo-dot">.ai</span></div>
                    <h3>Set New Password</h3>
                </div>
                
                <div className="content-wrapper">
                    <form onSubmit={handleSubmit} className="login-form">
                        {error && <p style={{ color: '#dc3545', marginBottom: '15px', fontWeight: 'bold' }}>{error}</p>}
                        {message && <p style={{ color: '#28a745', marginBottom: '15px', fontWeight: 'bold' }}>{message}</p>}

                        <input 
                            type="password" 
                            placeholder="Enter New Password (min 6 chars)" 
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required 
                        />
                        <input 
                            type="password" 
                            placeholder="Confirm New Password" 
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required 
                        />
                        <button type="submit" className="login-button">RESET PASSWORD</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ResetPasswordPage;