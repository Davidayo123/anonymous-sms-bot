/**
 * Utility Functions — Toast notifications, formatting, character counter
 */

// ========================
// Toast Notification System
// ========================
const Toast = {
  container: null,

  init() {
    this.container = document.getElementById('toast-container');
  },

  /**
   * Show a toast notification
   * @param {string} message - Toast message
   * @param {'success'|'error'|'info'} type - Toast type
   * @param {number} duration - Auto-dismiss duration in ms (0 = manual close)
   */
  show(message, type = 'info', duration = 4000) {
    if (!this.container) this.init();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
      success: '✅',
      error: '❌',
      info: 'ℹ️'
    };

    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="Toast.dismiss(this.parentElement)">✕</button>
    `;

    this.container.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => this.dismiss(toast), duration);
    }

    return toast;
  },

  /**
   * Dismiss a toast with animation
   */
  dismiss(toastElement) {
    if (!toastElement || toastElement.classList.contains('removing')) return;
    toastElement.classList.add('removing');
    setTimeout(() => {
      if (toastElement.parentElement) {
        toastElement.parentElement.removeChild(toastElement);
      }
    }, 300);
  },

  success(message, duration) { return this.show(message, 'success', duration); },
  error(message, duration) { return this.show(message, 'error', duration); },
  info(message, duration) { return this.show(message, 'info', duration); }
};

// ========================
// Formatting Utilities
// ========================
const Format = {
  /**
   * Format phone number for display
   * +2348012345678 → +234 801 234 5678
   */
  phoneNumber(phone) {
    if (!phone) return '—';
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('+234') && cleaned.length === 14) {
      return `+234 ${cleaned.slice(4, 7)} ${cleaned.slice(7, 10)} ${cleaned.slice(10)}`;
    }
    return cleaned;
  },

  /**
   * Format date for display
   */
  date(dateStr) {
    if (!dateStr) return '—';
    const date = new Date(dateStr + (dateStr.includes('Z') ? '' : 'Z'));
    const now = new Date();
    const diff = now - date;

    // Less than 1 minute
    if (diff < 60000) return 'Just now';
    // Less than 1 hour
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    // Less than 24 hours
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    // Less than 7 days
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;

    // Full date
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  },

  /**
   * Truncate text
   */
  truncate(text, maxLength = 40) {
    if (!text) return '—';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '…';
  },

  /**
   * Get status label from status string
   */
  statusBadge(status) {
    const labels = {
      sent: 'Sent',
      delivered: 'Delivered',
      queued: 'Queued',
      failed: 'Failed',
      pending: 'Pending'
    };
    const label = labels[status] || status;
    return `<span class="status-badge status-${status}">${label}</span>`;
  }
};

// ========================
// Character Counter
// ========================
function initCharCounter(textareaId, counterId) {
  const textarea = document.getElementById(textareaId);
  const counter = document.getElementById(counterId);

  if (!textarea || !counter) return;

  textarea.addEventListener('input', () => {
    const len = textarea.value.length;
    const segments = Math.ceil(len / 160) || 1;
    const currentSegmentChars = len % 160 || (len > 0 ? 160 : 0);

    counter.textContent = `${len} / ${segments * 160} characters (${segments} SMS)`;

    counter.classList.remove('warning', 'danger');
    if (len > 1440) {
      counter.classList.add('danger');
    } else if (len > 480) {
      counter.classList.add('warning');
    }
  });
}

// ========================
// Debounce utility
// ========================
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
