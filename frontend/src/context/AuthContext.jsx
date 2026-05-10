import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api, { setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    delete api.defaults.headers.common['Authorization'];
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  /**
   * Step 1 of login: validate password, server emails a 6-digit code.
   * Returns { challenge_token, email } on success — no JWT yet.
   */
  const loginRequestCode = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    return { challengeToken: data.challenge_token, email };
  }, []);

  /**
   * Step 2 of login: submit the 6-digit code.
   * On success, server returns the real session JWT and we mark user as authenticated.
   */
  const loginVerifyCode = useCallback(async (challengeToken, code, email) => {
    const { data } = await api.post('/auth/verify-2fa', {
      challenge_token: challengeToken,
      code,
    });
    setToken(data.token);
    setUser({ email });
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
  }, []);

  const register = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/register', { email, password });
    setToken(data.token);
    setUser({ email });
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
  }, []);

  const forgotPassword = useCallback(async (email) => {
    await api.post('/auth/forgot-password', { email });
  }, []);

  const resetPassword = useCallback(async (token, password) => {
    await api.post('/auth/reset-password', { token, password });
  }, []);

  return (
    <AuthContext.Provider value={{
      token, user,
      loginRequestCode, loginVerifyCode,
      register, logout,
      forgotPassword, resetPassword,
      isAuthenticated: !!token,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
