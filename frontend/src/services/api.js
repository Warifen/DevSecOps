import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

// Intercept 401 — token expired
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Clear auth header on expiry; App will redirect via ProtectedRoute
      delete api.defaults.headers.common['Authorization'];
    }
    return Promise.reject(err);
  },
);

export default api;
