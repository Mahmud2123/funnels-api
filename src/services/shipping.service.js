"use strict"

const { SHIPPING_RATES } = require('../config/constants');

/**
 * Calculate shipping fee based on Nigerian state and quantity
 * @param {string} state - Nigerian state
 * @param {number} quantity - Number of items
 * @returns {number} Shipping fee in Naira
 */
const calculateShippingFee = (state, quantity) => {
  // Find zone for state
  let zone = null;
  for (const [zoneName, zoneData] of Object.entries(SHIPPING_RATES)) {
    if (zoneData.states.includes(state)) {
      zone = zoneData;
      break;
    }
  }

  if (!zone) {
    // Default to highest rate if state not found
    zone = SHIPPING_RATES.NORTH_WEST;
  }

  const fee = zone.base + (zone.perItem * (quantity - 1));
  return Math.min(fee, 25000); // Cap at ₦25,000
};

/**
 * Get all shipping zones
 */
const getShippingZones = () => {
  return Object.entries(SHIPPING_RATES).map(([zone, data]) => ({
    zone,
    states: data.states,
    baseRate: data.base,
    perItemRate: data.perItem
  }));
};

module.exports = {
  calculateShippingFee,
  getShippingZones
};
