/**
 * Auth Page Logic — Login/Register form handlers
 */
document.addEventListener('DOMContentLoaded', () => {
  // If already authenticated, redirect to dashboard
  if (API.isAuthenticated()) {
    window.location.href = '/dashboard';
    return;
  }

  // DOM Elements
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const loginError = document.getElementById('login-error');
  const registerError = document.getElementById('register-error');
  const loginBtn = document.getElementById('login-btn');
  const registerBtn = document.getElementById('register-btn');

  // ========================
  // Tab Switching
  // ========================
  function switchTab(tab) {
    if (tab === 'login') {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      loginForm.classList.remove('hidden');
      registerForm.classList.add('hidden');
      loginError.style.display = 'none';
    } else {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      registerForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
      registerError.style.display = 'none';
    }
  }

  tabLogin.addEventListener('click', () => switchTab('login'));
  tabRegister.addEventListener('click', () => switchTab('register'));

  // ========================
  // Show Error Helper
  // ========================
  function showError(element, message) {
    element.textContent = message;
    element.style.display = 'block';
    element.style.animation = 'fadeInDown 0.3s ease';
  }

  function setLoading(button, loading) {
    if (loading) {
      button.classList.add('loading');
      button.disabled = true;
    } else {
      button.classList.remove('loading');
      button.disabled = false;
    }
  }

  // ========================
  // Login Handler
  // ========================
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.style.display = 'none';

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    if (!username || !password) {
      showError(loginError, 'Please fill in all fields.');
      return;
    }

    setLoading(loginBtn, true);

    const result = await API.post('/auth/login', { username, password });

    setLoading(loginBtn, false);

    if (result.success) {
      API.setToken(result.token);
      API.setUser(result.user);
      window.location.href = '/dashboard';
    } else {
      showError(loginError, result.error || 'Login failed.');
    }
  });

  // ========================
  // Register Handler
  // ========================
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    registerError.style.display = 'none';

    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;

    if (!username || !password || !confirm) {
      showError(registerError, 'Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      showError(registerError, 'Password must be at least 6 characters.');
      return;
    }

    if (password !== confirm) {
      showError(registerError, 'Passwords do not match.');
      return;
    }

    setLoading(registerBtn, true);

    const result = await API.post('/auth/register', { username, password });

    setLoading(registerBtn, false);

    if (result.success) {
      API.setToken(result.token);
      API.setUser(result.user);
      window.location.href = '/dashboard';
    } else {
      showError(registerError, result.error || 'Registration failed.');
    }
  });
});
