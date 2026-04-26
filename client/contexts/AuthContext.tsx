import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@/services/api';
import { logger } from '@/services/logger';

interface User {
  id: number;
  username: string;
  email: string;
  nickname?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAuthData();
  }, []);

  const loadAuthData = async () => {
    try {
      const savedToken = await AsyncStorage.getItem('auth_token');
      const savedUser = await AsyncStorage.getItem('auth_user');

      if (savedToken && savedUser) {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
        apiClient.setToken(savedToken);
        logger.setUserInfo(JSON.parse(savedUser).id);
      }
    } catch (error) {
      console.error('Failed to load auth data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username: string, password: string) => {
    try {
      logger.info('User attempting to login', { username });

      const response = await apiClient.post<{ user: User; token: string }>('/api/v1/auth/login', {
        username,
        password,
      });

      if (response.error || !response.data) {
        logger.error('Login failed', { error: response.error });
        return { success: false, error: response.error || '登录失败' };
      }

      const { user: userData, token: newToken } = response.data;

      setToken(newToken);
      setUser(userData);
      apiClient.setToken(newToken);
      logger.setUserInfo(userData.id);

      await AsyncStorage.setItem('auth_token', newToken);
      await AsyncStorage.setItem('auth_user', JSON.stringify(userData));

      logger.info('User logged in successfully', { userId: userData.id });

      return { success: true };
    } catch (error) {
      logger.error('Login error', { error });
      return { success: false, error: '网络错误' };
    }
  };

  const register = async (username: string, email: string, password: string) => {
    try {
      logger.info('User attempting to register', { username, email });

      const response = await apiClient.post<{ user: User; token: string }>('/api/v1/auth/register', {
        username,
        email,
        password,
      });

      if (response.error || !response.data) {
        logger.error('Registration failed', { error: response.error });
        return { success: false, error: response.error || '注册失败' };
      }

      const { user: userData, token: newToken } = response.data;

      setToken(newToken);
      setUser(userData);
      apiClient.setToken(newToken);
      logger.setUserInfo(userData.id);

      await AsyncStorage.setItem('auth_token', newToken);
      await AsyncStorage.setItem('auth_user', JSON.stringify(userData));

      logger.info('User registered successfully', { userId: userData.id });

      return { success: true };
    } catch (error) {
      logger.error('Registration error', { error });
      return { success: false, error: '网络错误' };
    }
  };

  const logout = async () => {
    try {
      logger.info('User logging out', { userId: user?.id });

      setToken(null);
      setUser(null);
      apiClient.clearToken();
      logger.setUserInfo(0);
      logger.clearRoomInfo();

      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('auth_user');

      logger.info('User logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      AsyncStorage.setItem('auth_user', JSON.stringify(updatedUser));
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!user && !!token,
    isLoading,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
