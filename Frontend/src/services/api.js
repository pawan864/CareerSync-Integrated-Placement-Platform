import axios from 'axios';

/**
 * Axios instance configured for the CareerSync API.
 * Uses the VITE_API_URL environment variable for the base URL,
 * falling back to a local development URL if not provided.
 * @constant {import('axios').AxiosInstance}
 */
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    withCredentials: true,
    timeout: 30000,
});

/**
 * Request interceptor to automatically attach the JWT token to outgoing requests.
 * The token is retrieved from localStorage.
 */
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const reqUrl = String(error?.config?.url || '');
        const isPublicOrAuthCheck =
            reqUrl.includes('/auth/login') ||
            reqUrl.includes('/auth/verify-otp') ||
            reqUrl.includes('/auth/register') ||
            reqUrl.includes('/admin/emergency-login') ||
            reqUrl.includes('/admin/site-status');

        if (status === 401 && !isPublicOrAuthCheck && localStorage.getItem('token')) {
            try {
                localStorage.removeItem('token');
                localStorage.removeItem('careersync_user_cache');
                localStorage.removeItem('careersync_last_activity');
                window.dispatchEvent(new CustomEvent('careersync_session_expired'));
            } catch {}
        }
        return Promise.reject(error);
    }
);

export default api;
