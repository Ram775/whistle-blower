import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
    withCredentials: true, // ✅ Ye line cookies ko automatically bhejegi
});

// ❌ Request Interceptor hata diya (ab Authorization header ki zaroorat nahi)

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url || '';
        
        const isPublicRequest = 
            url.includes('/login') || 
            url.includes('/account_login') || 
            url.includes('/forgot-password') || 
            url.includes('/send-otp') || 
            url.includes('/verify-otp') ||
            url.includes('-public') || 
            url.includes('/master/states/list') || 
            url.includes('/master/districts/get_list') ||
            url.includes('/master/cities/get_list') ||
            url.includes('/master/countries/list');

        // ✅ 401 aane par session expire maan lo
        if (error.response?.status === 401 && !isPublicRequest) {
            // LocalStorage clean karne ki zaroorat nahi hai, cookie khud clear ho jayegi ya 
            // next login pe overwrite ho jayegi
            
            if (window.location.pathname.startsWith('/admin')) {
                window.location.href = '/admin/login';
            } else {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;