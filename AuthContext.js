import React, { createContext, useState, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null); 

    const login = (userData) => {
        setUser(userData);
    };

    const logout = () => {
        setUser(null);
    };

    const updateUser = (updates) => {
        setUser((prevUser) => ({ ...prevUser, ...updates }));
    };

    const isAuthenticated = !!user;
    const isAdmin = user && user.role === 'admin';

    return (
        <AuthContext.Provider value={{ user, isAuthenticated, isAdmin, login, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);