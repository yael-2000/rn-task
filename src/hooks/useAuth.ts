import { useCallback } from 'react';

import { useAuthStore } from '../store/authStore';

export function useAuth() {
  const status = useAuthStore((s) => s.status);
  const userEmail = useAuthStore((s) => s.userEmail);
  const error = useAuthStore((s) => s.error);
  const loginAction = useAuthStore((s) => s.login);
  const logoutAction = useAuthStore((s) => s.logout);
  const clearError = useAuthStore((s) => s.clearError);

  const login = useCallback(
    async (email: string, password: string) => {
      await loginAction(email, password);
    },
    [loginAction],
  );

  const logout = useCallback(async () => {
    await logoutAction();
  }, [logoutAction]);

  return {
    status,
    userEmail,
    error,
    isBootstrapping: status === 'bootstrapping',
    isAuthenticated: status === 'authenticated',
    login,
    logout,
    clearError,
  };
}
