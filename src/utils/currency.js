

"use strict";

/**
 * Format amount to Nigerian Naira
 * @param {number} amount - Amount in Naira
 * @returns {string} Formatted currency string
 */
const formatNaira = (amount) => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '₦0.00';
  }
  
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

/**
 * Format number with Nigerian locale
 * @param {number} number 
 * @returns {string}
 */
const formatNumber = (number) => {
  return new Intl.NumberFormat('en-NG').format(number);
};

/**
 * Parse currency string back to number
 * @param {string} currencyString 
 * @returns {number}
 */
const parseNaira = (currencyString) => {
  const cleaned = currencyString.replace(/[₦,]/g, '');
  return parseFloat(cleaned) || 0;
};

module.exports = {
  formatNaira,
  formatNumber,
  parseNaira
};
