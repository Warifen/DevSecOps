import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

let onUnauthorized = null;
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      delete api.defaults.headers.common['Authorization'];
      if (onUnauthorized) onUnauthorized();
    }
    return Promise.reject(err);
  },
);

export default api;
