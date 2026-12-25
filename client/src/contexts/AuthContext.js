import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';
import {
  getAuthToken,
  setAuthToken,
  removeAuthToken,
  migrateFromLocalStorage,
  syncWithLocalStorage,
  areCookiesEnabled
} from '../utils/cookies';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {

    return getAuthToken() || localStorage.getItem('filmfusion-token');
  });
  const [loading, setLoading] = useState(true);
  const [cookiesEnabled, setCookiesEnabled] = useState(true);

  useEffect(() => {

    const initializeCookies = () => {
      const enabled = areCookiesEnabled();
      setCookiesEnabled(enabled);

      if (enabled) {

        migrateFromLocalStorage();

        syncWithLocalStorage();
      }
    };

    initializeCookies();
  }, []);

  const logout = useCallback(async () => {
    try {

      await authAPI.logout();
    } catch (error) {
      console.warn('Server logout failed:', error);
    }

    setUser(null);
    setToken(null);

    if (cookiesEnabled) {
      removeAuthToken();
    }
    localStorage.removeItem('filmfusion-token');
  }, [cookiesEnabled]);

  useEffect(() => {
    const validateToken = async () => {
      try {
        const response = await authAPI.getProfile();
        setUser(response.data);
      } catch (error) {
        console.error('Token validation error:', error);

        if (error.response?.status === 401 || error.response?.status === 403) {
          logout();
        } else if (error.response?.status >= 500) {

          console.warn('Server error during token validation, keeping token for retry');

          const tokenPayload = JSON.parse(atob(token.split('.')[1]));
          setUser({ id: tokenPayload.userId, email: 'Loading...', name: 'Loading...' });
        } else {

          logout();
        }
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      validateToken();
    } else {
      setLoading(false);
    }
  }, [token, logout]);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);

    if (cookiesEnabled) {
      setAuthToken(authToken);
    }
    localStorage.setItem('filmfusion-token', authToken);
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
    cookiesEnabled
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
