import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import { tokenStorage } from '../../../utils/storage';

const AuthContext = createContext(null);

export const AUTH_QUERY_KEY = ['auth', 'me'];

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => tokenStorage.get());

  const {
    data: organization,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: authApi.getMe,
    enabled: Boolean(token),
    retry: false,
    staleTime: 5 * 60 * 1000
  });

  const clearAuthSession = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    queryClient.removeQueries({ queryKey: AUTH_QUERY_KEY });
  }, [queryClient]);

  const setAuthSession = useCallback(
    (newToken, orgData) => {
      tokenStorage.set(newToken);
      setToken(newToken);
      if (orgData) {
        queryClient.setQueryData(AUTH_QUERY_KEY, orgData);
      }
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.get()) {
        await authApi.logout();
      }
    } catch {
      // Clear local session even if server logout fails
    } finally {
      clearAuthSession();
      queryClient.clear();
    }
  }, [clearAuthSession, queryClient]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthSession();
    };
    window.addEventListener('eventflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('eventflow:unauthorized', handleUnauthorized);
  }, [clearAuthSession]);

  const isAuthenticated = Boolean(token && organization);

  return (
    <AuthContext.Provider
      value={{
        token,
        organization: organization || null,
        isAuthenticated,
        isLoading: Boolean(token) && isLoading,
        isError,
        error,
        refetchOrganization: refetch,
        setAuthSession,
        clearAuthSession,
        logout
      }}
    >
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
