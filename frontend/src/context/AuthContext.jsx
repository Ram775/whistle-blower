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

  // Restore existing session
  const checkAuthStatus = useCallback(async (type = "customer") => {
    try {
      const response =
        type === "admin"
          ? await authService.getProfile()
          : await authService.getCustomerProfile();

      if (response?.status) {
        const userData = response.data || response.user;
        setUser(userData || null);
        return userData || null;
      }

      setUser(null);
      return null;
    } catch (error) {
      setUser(null);
      return null;
    }
  }, []);

  // Initial session restoration
  useEffect(() => {
    let active = true;

    const initializeAuth = async () => {
      const pathname = window.location.pathname;

      const isAdminRoute =
        pathname.startsWith("/admin/") &&
        !pathname.startsWith("/admin/login") &&
        !pathname.startsWith("/admin/forgot-password") &&
        !pathname.startsWith("/admin/reset-password");

      // Public customer pages - no session check required
      const publicCustomerPaths = [
        "/",
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
      ];

      const isPublicCustomerRoute = publicCustomerPaths.includes(pathname);

      try {
        if (isAdminRoute) {
          const response = await authService.getProfile();

          if (active) {
            setUser(response?.status ? response.data || response.user : null);
          }
        } else if (!isPublicCustomerRoute) {
          const response = await authService.getCustomerProfile();

          if (active) {
            setUser(response?.status ? response.data || response.user : null);
          }
        }
      } catch (error) {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      active = false;
    };
  }, []);

  // Login
  const login = (userData) => {
    setUser(userData);
  };

  // Admin Logout
  const logout = async () => {
    try {
      await authService.adminLogout();
    } catch (error) {
      console.error("Admin Logout Error:", error);
    } finally {
      setUser(null);
      window.location.replace("/admin/login");
    }
  };

  // Customer Logout
  const customerLogout = async () => {
    try {
      await authService.customerLogout();
    } catch (error) {
      console.error("Customer Logout Error:", error);
    } finally {
      setUser(null);
      window.location.replace("/login");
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
        customerLogout,
        checkAuthStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
