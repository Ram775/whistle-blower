import {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
} from "react";

import { authService } from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuthStatus = useCallback(async () => {
    try {
      const response = await authService.getProfile();

      if (response.status) {
        setUser(response.data);
      } else {
        setUser(null);
      }
    } catch (error) {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const isAdminRoute =
      window.location.pathname.startsWith("/admin") &&
      !window.location.pathname.startsWith("/admin/login") &&
      !window.location.pathname.startsWith("/admin/forgot-password") &&
      !window.location.pathname.startsWith("/admin/reset-password");

    if (!isAdminRoute) {
      setLoading(false);
      return;
    }

    checkAuthStatus().finally(() => {
      setLoading(false);
    });
  }, [checkAuthStatus]);

  const login = (userData) => {
    setUser(userData);
  };

  const logout = async () => {
    try {
      await authService.adminLogout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setUser(null);
      window.location.replace("/admin/login");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        logout,
        checkAuthStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);