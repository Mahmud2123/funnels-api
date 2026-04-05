
"use strict";

/**
 * Validate Nigerian phone numbers
 * Supports formats: 080..., 081..., 070..., 090..., 091..., +234..., 234...
 * @param {string} phone 
 * @returns {object} { isValid: boolean, normalized: string, error: string|null }
 */
const validateNigerianPhone = (phone) => {
  if (!phone || typeof phone !== 'string') {
    return { isValid: false, normalized: null, error: 'Phone number is required' };
  }

  // Remove all non-digit characters except +
  let cleaned = phone.replace(/[^\d+]/g, '');
  
  // Handle international format
  if (cleaned.startsWith('+234')) {
    cleaned = cleaned.substring(1); // Remove + for uniform processing
  }
  
  // Convert 234 prefix to 0 prefix
  if (cleaned.startsWith('234') && cleaned.length === 13) {
    cleaned = '0' + cleaned.substring(3);
  }
  
  // Validate Nigerian mobile formats
  const validPrefixes = ['070', '080', '081', '090', '091'];
  const prefix = cleaned.substring(0, 3);
  
  // Check if starts with valid prefix and has correct length
  if (!validPrefixes.includes(prefix)) {
    return { 
      isValid: false, 
      normalized: null, 
      error: 'Invalid Nigerian mobile prefix. Must start with 070, 080, 081, 090, or 091' 
    };
  }
  
  if (cleaned.length !== 11) {
    return { 
      isValid: false, 
      normalized: null, 
      error: 'Phone number must be 11 digits' 
    };
  }
  
  // Return normalized format (0 prefix)
  return { 
    isValid: true, 
    normalized: cleaned,
    international: '+234' + cleaned.substring(1),
    error: null 
  };
};

module.exports = { validateNigerianPhone };
