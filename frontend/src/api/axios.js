import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
});


const isPublicRequest = (url = "") => {
  const publicEndpoints = [
    "/login",
    "/account_login",
    "/logout",
    "/forgot-password",
    "/reset-password",
    "/send-otp",
    "/verify-otp",
    "/profile",
    "-public",
    "/master/states/list",
    "/master/districts/get_list",
    "/master/cities/get_list",
    "/master/countries/list",
  ];

  return publicEndpoints.some((endpoint) => url.includes(endpoint));
};


// Response Interceptor
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const url = error.config?.url || "";
    const status = error.response?.status;
    const pathname = window.location.pathname;

    if (status !== 401) {
      return Promise.reject(error);
    }

    if (isPublicRequest(url)) {
      return Promise.reject(error);
    }

    if (pathname.startsWith("/admin")) {
      if (pathname === "/admin/login") {
        return Promise.reject(error);
      }

      window.location.replace("/admin/login");

      return Promise.reject(error);
    }

    if (pathname === "/login") {
      return Promise.reject(error);
    }

    window.location.replace("/login");

    return Promise.reject(error);
  },
);

export default api;
