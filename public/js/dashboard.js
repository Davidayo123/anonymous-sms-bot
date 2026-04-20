/**
 * Dashboard Controller — Main logic for the SMS dashboard
 */
document.addEventListener('DOMContentLoaded', () => {
  // Auth check
  if (!API.isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  // State
  let currentPage = 1;
  let currentSearch = '';
  let currentFilter = '';

  // ========================
  // Initialize
  // ========================
  function init() {
    setupUserInfo();
    loadStats();
    loadMessages();
    setupEventListeners();
    initCharCounter('sms-message', 'char-counter');
    Toast.init();
  }

  // ========================
  // User Info
  // ========================
  function setupUserInfo() {
    const user = API.getUser();
    if (user) {
      const avatar = document.getElementById('user-avatar');
      const label = document.getElementById('user-label');
      if (avatar) avatar.textContent = user.username.charAt(0).toUpperCase();
      if (label) label.textContent = user.username;
    }
  }

  // ========================
  // Load Stats
  // ========================
  async function loadStats() {
    const result = await API.get('/messages/stats');
    if (result.success) {
      const d = result.data;
      animateCounter('stat-total', d.totalMessages);
      document.getElementById('stat-success').textContent = d.successRate + '%';
      animateCounter('stat-today', d.todayMessages);
      animateCounter('stat-senders', d.activeSenderIds);
    }
  }

  /**
   * Animate a counter from 0 to target value
   */
  function animateCounter(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const duration = 800;
    const start = Date.now();
    const startVal = parseInt(el.textContent) || 0;

    function update() {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (target - startVal) * ease);
      el.textContent = current;

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  // ========================
  // Load Messages
  // ========================
  async function loadMessages(page = 1) {
    currentPage = page;
    let endpoint = `/messages?page=${page}&limit=10`;
    if (currentSearch) endpoint += `&search=${encodeURIComponent(currentSearch)}`;
    if (currentFilter) endpoint += `&status=${encodeURIComponent(currentFilter)}`;

    const result = await API.get(endpoint);
    if (result.success) {
      renderMessages(result.data.messages);
      renderPagination(result.data.pagination);
    }
  }

  /**
   * Render messages table
   */
  function renderMessages(messages) {
    const tbody = document.getElementById('messages-tbody');
    const empty = document.getElementById('empty-state');

    if (!messages || messages.length === 0) {
      tbody.innerHTML = '';
      empty.style.display = 'block';
      return;
    }

    empty.style.display = 'none';

    tbody.innerHTML = messages.map(msg => `
      <tr>
        <td><span class="msg-recipient">${Format.phoneNumber(msg.recipient)}</span></td>
        <td><span class="msg-preview" title="${escapeHtml(msg.message)}">${escapeHtml(Format.truncate(msg.message, 35))}</span></td>
        <td><span class="msg-sender-id">🏷️ ${escapeHtml(msg.sender_id)}</span></td>
        <td>${Format.statusBadge(msg.status)}</td>
        <td><span class="msg-date">${Format.date(msg.created_at)}</span></td>
      </tr>
    `).join('');
  }

  /**
   * Render pagination controls
   */
  function renderPagination(pagination) {
    const paginationEl = document.getElementById('pagination');
    const paginationInfo = document.getElementById('pagination-info');
    const paginationControls = document.getElementById('pagination-controls');

    if (pagination.total === 0) {
      paginationEl.style.display = 'none';
      return;
    }

    paginationEl.style.display = 'flex';

    const start = (pagination.page - 1) * pagination.limit + 1;
    const end = Math.min(pagination.page * pagination.limit, pagination.total);
    paginationInfo.textContent = `Showing ${start}-${end} of ${pagination.total}`;

    let controls = '';

    // Previous button
    controls += `<button class="page-btn" ${pagination.page <= 1 ? 'disabled' : ''} 
                  onclick="window.__loadMessages(${pagination.page - 1})">‹ Prev</button>`;

    // Page buttons (show max 5)
    const totalPages = pagination.totalPages;
    let startPage = Math.max(1, pagination.page - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

    for (let i = startPage; i <= endPage; i++) {
      controls += `<button class="page-btn ${i === pagination.page ? 'active' : ''}" 
                    onclick="window.__loadMessages(${i})">${i}</button>`;
    }

    // Next button
    controls += `<button class="page-btn" ${pagination.page >= totalPages ? 'disabled' : ''} 
                  onclick="window.__loadMessages(${pagination.page + 1})">Next ›</button>`;

    paginationControls.innerHTML = controls;
  }

  // Expose loadMessages globally for pagination onclick
  window.__loadMessages = loadMessages;

  // ========================
  // Send SMS Handler
  // ========================
  async function handleSendSMS(e) {
    e.preventDefault();

    const phoneInput = document.getElementById('sms-phone');
    const messageInput = document.getElementById('sms-message');
    const senderSelect = document.getElementById('sender-id-select');
    const customSenderInput = document.getElementById('custom-sender-id');
    const sendBtn = document.getElementById('send-btn');

    // Get values
    let phone = phoneInput.value.trim();
    const message = messageInput.value.trim();
    let senderId = senderSelect.value;

    // Add + prefix if missing
    if (phone && !phone.startsWith('+')) {
      phone = '+' + phone;
    }

    // Use custom sender ID if selected
    if (senderId === 'custom') {
      senderId = customSenderInput.value.trim();
      if (!senderId) {
        Toast.error('Please enter a custom sender ID.');
        return;
      }
    }

    if (!phone || !message) {
      Toast.error('Please fill in phone number and message.');
      return;
    }

    // Set loading state
    sendBtn.classList.add('loading');
    sendBtn.disabled = true;

    const result = await API.post('/sms/send', { to: phone, message, senderId });

    sendBtn.classList.remove('loading');
    sendBtn.disabled = false;

    if (result.success) {
      Toast.success(result.data?.simulated 
        ? '📱 SMS simulated successfully! (Configure Termii for real sending)' 
        : '🚀 SMS sent successfully!');

      // Pulse animation on send button
      sendBtn.classList.add('send-success');
      setTimeout(() => sendBtn.classList.remove('send-success'), 600);

      // Clear form
      phoneInput.value = '';
      messageInput.value = '';
      senderSelect.value = 'N-Alert';
      document.getElementById('custom-sender-wrapper').classList.remove('visible');
      
      // Trigger char counter update
      messageInput.dispatchEvent(new Event('input'));

      // Refresh stats and messages
      loadStats();
      loadMessages(1);
    } else {
      Toast.error(result.error || 'Failed to send SMS.');
    }
  }

  // ========================
  // Event Listeners
  // ========================
  function setupEventListeners() {
    // SMS form submit
    document.getElementById('sms-form').addEventListener('submit', handleSendSMS);

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
      API.logout();
    });

    // Custom sender ID toggle
    document.getElementById('sender-id-select').addEventListener('change', (e) => {
      const wrapper = document.getElementById('custom-sender-wrapper');
      if (e.target.value === 'custom') {
        wrapper.classList.add('visible');
        document.getElementById('custom-sender-id').focus();
      } else {
        wrapper.classList.remove('visible');
      }
    });

    // Search with debounce
    document.getElementById('search-input').addEventListener('input', debounce((e) => {
      currentSearch = e.target.value.trim();
      loadMessages(1);
    }, 400));

    // Status filter
    document.getElementById('status-filter').addEventListener('change', (e) => {
      currentFilter = e.target.value;
      loadMessages(1);
    });
  }

  // ========================
  // Escape HTML utility
  // ========================
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Make escapeHtml available globally for template literals
  window.escapeHtml = escapeHtml;

  // ========================
  // Start
  // ========================
  init();
});
