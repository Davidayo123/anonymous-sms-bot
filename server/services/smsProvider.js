/**
 * Termii SMS service wrapper
 */

let isConfigured = false;

/**
 * Initialize the configuration for Termii
 */
function initTwilio() {
  // We keep the function name initTwilio to avoid changing server.js
  // but it now initializes Termii
  const apiKey = process.env.TERMII_API_KEY;

  if (!apiKey || apiKey === 'YOUR_API_KEY_HERE' || apiKey === 'your_termii_api_key_here') {
    console.warn('⚠️  Termii credentials not configured. SMS sending will be simulated.');
    isConfigured = false;
    return null;
  }

  isConfigured = true;
  console.log('✅ Termii SMS client initialized');
  return true;
}

/**
 * Send SMS via Termii
 * @param {string} to - Recipient phone number (E.164)
 * @param {string} message - SMS body
 * @param {string} senderId - Custom sender ID (alphanumeric)
 * @returns {Object} Result with status, sid, error
 */
async function sendSMS(to, message, senderId) {
  // Simplify phone number: Termii expects format like 2348000000000 (without the + sign)
  const formattedPhone = to.replace('+', '');
  const derivedSenderId = senderId || process.env.DEFAULT_SENDER_ID || 'N-Alert';

  // If Termii is not configured, simulate the send
  if (!isConfigured) {
    console.log(`📱 [SIMULATED TERMII] SMS to ${formattedPhone} from "${derivedSenderId}": ${message.substring(0, 50)}...`);
    return {
      success: true,
      sid: 'SIM_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      status: 'sent',
      simulated: true
    };
  }

  try {
    const url = `${process.env.TERMII_BASE_URL || 'https://api.termii.com'}/api/sms/send`;
    const payload = {
      to: formattedPhone,
      from: derivedSenderId,
      sms: message,
      type: 'plain',
      // 'generic' is for promotional, 'dnd' is for transactional (often requires special approval/sender ID)
      channel: 'generic', 
      api_key: process.env.TERMII_API_KEY,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Termii API error');
    }

    if (data.message === 'Successfully Sent') {
        return {
            success: true,
            sid: data.message_id,
            status: 'sent'
        };
    } else {
        throw new Error(data.message || 'Termii failed to send the message');
    }

  } catch (err) {
    console.error('❌ Termii send error:', err.message);
    return {
      success: false,
      error: err.message,
      status: 'failed'
    };
  }
}

// Exporting initTwilio as the name to avoid breaking server.js
module.exports = { initTwilio, sendSMS };
