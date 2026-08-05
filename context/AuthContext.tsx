'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { PublicUser, AuthResult } from '@/types/auth';
import { authService } from '@/lib/services';

interface AuthContextType {
  currentUser: PublicUser | null;
  isLoading: boolean;
  loadError: string | null;
  login: (username: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; message?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Diagnóstico: si getCurrentUser() falla (ej. permisos de Firestore,
  // configuración de Firebase incompleta), antes la pantalla se quedaba en
  // "Cargando..." para siempre sin ninguna pista. Ahora el error se guarda
  // aquí y app/page.tsx lo muestra en pantalla en vez de colgarse.
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authService
      .getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setCurrentUser(user);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('AuthContext: getCurrentUser() falló:', err);
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err));
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<AuthResult> => {
    const result = await authService.login(username, password);
    if (result.success) {
      setCurrentUser(result.user);
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setCurrentUser(null);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!currentUser) return { success: false, message: 'No hay sesión activa.' };
      return authService.changeOwnPassword(currentUser.id, currentPassword, newPassword);
    },
    [currentUser]
  );

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, loadError, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
