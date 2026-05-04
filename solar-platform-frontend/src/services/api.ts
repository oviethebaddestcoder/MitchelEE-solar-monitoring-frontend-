import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL ;

// Helper to get token from zustand persist storage
const getAuthToken = (): string | null => {
  try {
    // Try zustand persist first
    const authStorage = localStorage.getItem('auth-storage');
    if (authStorage) {
      const parsed = JSON.parse(authStorage);
      if (parsed.state?.token) {
        return parsed.state.token;
      }
    }
    
    // Fallback to manual backup
    const manualAuth = localStorage.getItem('manual-auth-backup');
    if (manualAuth) {
      const parsed = JSON.parse(manualAuth);
      return parsed.token || null;
    }
    
    return null;
  } catch (error) {
    console.error('Error reading auth token:', error);
    return null;
  }
};

// Main API instance (with auth)
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('🔑 API Request with token:', {
        url: config.url,
        method: config.method,
        hasToken: true,
        tokenPrefix: token.substring(0, 20) + '...'
      });
    } else {
      console.log(' API Request without token:', {
        url: config.url,
        method: config.method
      });
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(' API Response success:', {
      url: response.config.url,
      status: response.status
    });
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url;
    
    console.error('❌ API Response error:', {
      url,
      status,
      message: error.response?.data?.message || error.message
    });
    
    if (status === 401) {
      console.warn(' 401 Unauthorized - Checking if we should clear auth...');
      
      // Don't clear auth if:
      // 1. This is a login request (already handled)
      // 2. We just logged in (within last 5 seconds)
      const isLoginRequest = url?.includes('/auth/login');
      
      if (isLoginRequest) {
        console.log('ℹ 401 on login request - not clearing auth');
        return Promise.reject(error);
      }
      
      // Check when auth was last set
      try {
        const manualAuth = localStorage.getItem('manual-auth-backup');
        if (manualAuth) {
          const parsed = JSON.parse(manualAuth);
          const timeSinceAuth = Date.now() - (parsed.timestamp || 0);
          
          if (timeSinceAuth < 5000) {
            console.warn('⏳ Auth was just set (<5s ago), NOT clearing - might be race condition');
            return Promise.reject(error);
          }
        }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        // Continue with clearing
      }
      
      console.error('🚨 Clearing auth due to 401 and redirecting to login');
      console.trace('👆 401 interceptor call stack');
      
      // Clear the zustand persisted storage AND manual backup
      localStorage.removeItem('auth-storage');
      localStorage.removeItem('manual-auth-backup');
      
      // Redirect to login
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// Public API instance (NO AUTH - NO REDIRECTS)
export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Log public API requests
publicApi.interceptors.request.use(
  (config) => {
    console.log('Public API Request:', {
      url: config.url,
      method: config.method
    });
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;