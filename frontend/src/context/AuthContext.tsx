import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthUser, fetchCurrentUser, loginApi, logoutApi } from '../services/api';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sms_auth_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load user profile if token exists on app load
  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      const storedToken = localStorage.getItem('sms_auth_token');
      if (!storedToken) {
        if (mounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const currentUser = await fetchCurrentUser();
        if (mounted) {
          setUser(currentUser);
          setToken(storedToken);
        }
      } catch (err) {
        console.warn('Session expired or invalid token:', err);
        localStorage.removeItem('sms_auth_token');
        if (mounted) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadUser();

    // Listen for global 401 unauthorized events to instantly sync state
    const handleUnauthorized = () => {
      if (mounted) {
        setUser(null);
        setToken(null);
        localStorage.removeItem('sms_auth_token');
      }
    };

    window.addEventListener('sms:unauthorized', handleUnauthorized);

    return () => {
      mounted = false;
      window.removeEventListener('sms:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await loginApi({ email, password });
    const { token: receivedToken, user: receivedUser } = res.data;

    localStorage.setItem('sms_auth_token', receivedToken);
    setToken(receivedToken);
    setUser(receivedUser);

    return receivedUser;
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch {
      // ignore network errors on logout
    } finally {
      localStorage.removeItem('sms_auth_token');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
