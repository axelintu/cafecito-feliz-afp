import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { login as loginService } from '../services/authService.js';
import {
  TOKEN_KEY,
  getToken,
  saveToken,
  clearToken,
  isTokenExpired,
  decodeToken,
} from '../utils/auth.js';

const AuthContext = createContext(null);

function userFromPayload(payload) {
  return {
    userId: payload.userId,
    firstName: payload.firstName,
    lastName: payload.lastName,
    role: payload.role
  };
}

function getInitialUser() {
  const token = getToken();
  const payload = token && !isTokenExpired(token) ? decodeToken(token) : null;
  if (!payload) {
    return null;
  }
  return userFromPayload(payload);
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(getInitialUser);

  // The storage event only fires in the other tabs: when one tab logs out,
  // the rest drop the user too.
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) {
        setUser(null);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = async (credentials) => {
    const { token } = await loginService(credentials);
    saveToken(token);

    const payload = decodeToken(token);
    if (!payload) throw new Error('Token inválido del backend');
    setUser(userFromPayload(payload));
  };

  // Both steps are needed: with only clearToken(), user stays set and the
  // guestOnly guard of /login sends you back in as if you had a session.
  // useCallback keeps the same function between renders, so an effect that
  // depends on it (Login) does not run again on every render.
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = { user, isAuthenticated: !!user, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider> ');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export { AuthProvider, useAuth };
