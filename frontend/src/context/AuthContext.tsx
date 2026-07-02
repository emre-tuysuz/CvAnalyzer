'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { MeResponseDto, LoginDto, RegisterDto, LoginResponseDto } from '@/lib/types';
import { apiGet, apiPost, getToken, setToken, removeToken } from '@/lib/api';

interface AuthContextType {
  user: MeResponseDto | null;
  token: string | null;
  loading: boolean;
  isAdmin: boolean;
  login: (dto: LoginDto) => Promise<void>;
  register: (dto: RegisterDto) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<MeResponseDto | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  const fetchMe = async () => {
    try {
      const userData = await apiGet<MeResponseDto>('/auth/me');
      setUser(userData);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = getToken();
      if (storedToken) {
        setTokenState(storedToken);
        try {
          // Pre-fetch user data if token exists
          await fetchMe();
        } catch {
          // fetchMe handles logout on error
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (dto: LoginDto) => {
    setLoading(true);
    try {
      const response = await apiPost<LoginResponseDto>('/auth/login', dto);
      setToken(response.token);
      setTokenState(response.token);
      await fetchMe();
    } finally {
      setLoading(false);
    }
  };

  const register = async (dto: RegisterDto) => {
    await apiPost('/auth/register', dto);
  };

  const logout = () => {
    removeToken();
    setTokenState(null);
    setUser(null);
    router.push('/login');
  };

  const isAdmin = user?.roles?.includes('Admin') ?? false;

  return (
    <AuthContext.Provider value={{ user, token, loading, isAdmin, login, register, logout, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
