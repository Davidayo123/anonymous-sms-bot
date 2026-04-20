/**
 * Input Validators for Phone Numbers, Messages, and Sender IDs
 */

/**
 * Validate phone number in E.164 format (e.g. +2348012345678)
 */
function validatePhoneNumber(phone) {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, error: 'Phone number is required.' };
  }

  // Strip spaces and dashes
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Must start with + and contain 7-15 digits
  const e164Regex = /^\+[1-9]\d{6,14}$/;
  
  if (!e164Regex.test(cleaned)) {
    return { 
      valid: false, 
      error: 'Invalid phone number. Use E.164 format (e.g. +2348012345678).' 
    };
  }

  return { valid: true, cleaned };
}

/**
 * Validate SMS message content
 */
function validateMessage(message) {
  if (!message || typeof message !== 'string') {
    return { valid: false, error: 'Message is required.' };
  }

  const trimmed = message.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: 'Message cannot be empty.' };
  }

  if (trimmed.length > 1600) {
    return { valid: false, error: 'Message too long. Maximum 1600 characters (10 SMS segments).' };
  }

  return { valid: true, trimmed };
}

/**
 * Validate Alphanumeric Sender ID
 * Rules: 1-11 characters, alphanumeric + spaces only, must contain at least one letter
 */
function validateSenderId(senderId) {
  if (!senderId || typeof senderId !== 'string') {
    return { valid: true, senderId: process.env.DEFAULT_SENDER_ID || 'Alert' };
  }

  const trimmed = senderId.trim();

  if (trimmed.length === 0) {
    return { valid: true, senderId: process.env.DEFAULT_SENDER_ID || 'Alert' };
  }

  if (trimmed.length > 11) {
    return { valid: false, error: 'Sender ID must be 11 characters or less.' };
  }

  // Must be alphanumeric (with spaces and hyphens allowed)
  if (!/^[a-zA-Z0-9 \-]+$/.test(trimmed)) {
    return { valid: false, error: 'Sender ID must be alphanumeric characters, spaces, or hyphens only.' };
  }

  // Must contain at least one letter
  if (!/[a-zA-Z]/.test(trimmed)) {
    return { valid: false, error: 'Sender ID must contain at least one letter.' };
  }

  return { valid: true, senderId: trimmed };
}

module.exports = { validatePhoneNumber, validateMessage, validateSenderId };
