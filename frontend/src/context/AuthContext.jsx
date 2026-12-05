
import {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
} from "react";

import { authService } from "../services/authService";

const AuthContext = createContext(null);

const getUserData = (response) => {
  return (
    response?.data?.user ||
    response?.user ||
    response?.data ||
    null
  );
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore authentication using HttpOnly cookie
  const checkAuthStatus = useCallback(async (type = "customer") => {
    try {
      const response =
        type === "admin"
          ? await authService.getProfile()
          : await authService.getCustomerProfile();

      if (response?.status) {
        const userData = getUserData(response);
        setUser(userData);
        return userData;
      }

      setUser(null);
      return null;
    } catch (error) {
      setUser(null);
      return null;
    }
  }, []);

  // Initial authentication restoration
  useEffect(() => {
    let active = true;

    const initializeAuth = async () => {
      const pathname = window.location.pathname;
      const isAdminPath = pathname.startsWith("/admin");

      const isAdminPublicRoute = [
        "/admin/login",
        "/admin/forgot-password",
        "/admin/reset-password",
      ].includes(pathname);

      const publicCustomerPaths = [
        "/",
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
      ];

      try {
        if (isAdminPath && isAdminPublicRoute) {
          return;
        }

        let response;

        if (isAdminPath) {
          response = await authService.getProfile();
        } else {
          if (publicCustomerPaths.includes(pathname)) {
            return;
          }

          response = await authService.getCustomerProfile();
        }

        if (active) {
          const userData = response?.status
            ? getUserData(response)
            : null;

          setUser(userData);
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
  const login = (userData, type) => {
    if (!userData) return;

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
