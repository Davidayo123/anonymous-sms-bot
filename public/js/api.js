/**
 * API Client — Centralized fetch wrapper with auth headers
 */
const API = {
  baseUrl: '/api',

  /**
   * Get stored JWT token
   */
  getToken() {
    return localStorage.getItem('sms_bot_token');
  },

  /**
   * Store JWT token
   */
  setToken(token) {
    localStorage.setItem('sms_bot_token', token);
  },

  /**
   * Store user info
   */
  setUser(user) {
    localStorage.setItem('sms_bot_user', JSON.stringify(user));
  },

  /**
   * Get stored user info
   */
  getUser() {
    try {
      return JSON.parse(localStorage.getItem('sms_bot_user'));
    } catch {
      return null;
    }
  },

  /**
   * Clear auth data and redirect to login
   */
  logout() {
    localStorage.removeItem('sms_bot_token');
    localStorage.removeItem('sms_bot_user');
    window.location.href = '/';
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return !!this.getToken();
  },

  /**
   * Core fetch wrapper with auth headers and error handling
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getToken();

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...options.headers,
      },
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);

      // Auto-redirect on 401
      if (response.status === 401) {
        this.logout();
        return { success: false, error: 'Session expired. Please log in again.' };
      }

      const data = await response.json();
      return data;
    } catch (err) {
      console.error('API request failed:', err);
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  },

  // Convenience methods
  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  async post(endpoint, body) {
    return this.request(endpoint, { method: 'POST', body });
  }
};
