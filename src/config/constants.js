
"use strict";

// Nigerian States with shipping zones
const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo',
  'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa',
  'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba',
  'Yobe', 'Zamfara'
];

// Shipping fee calculation based on zones (in Naira)
const SHIPPING_RATES = {
  LAGOS: { states: ['Lagos'], base: 1500, perItem: 500 },
  SOUTH_WEST: { states: ['Ogun', 'Ondo', 'Osun', 'Oyo', 'Ekiti'], base: 2500, perItem: 800 },
  SOUTH_SOUTH: { 
    states: ['Akwa Ibom', 'Bayelsa', 'Cross River', 'Delta', 'Edo', 'Rivers'], 
    base: 3000, 
    perItem: 1000 
  },
  SOUTH_EAST: { states: ['Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo'], base: 3000, perItem: 1000 },
  NORTH_CENTRAL: { 
    states: ['Benue', 'FCT', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Plateau'], 
    base: 3500, 
    perItem: 1200 
  },
  NORTH_EAST: { 
    states: ['Adamawa', 'Bauchi', 'Borno', 'Gombe', 'Taraba', 'Yobe'], 
    base: 4000, 
    perItem: 1500 
  },
  NORTH_WEST: { 
    states: ['Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Sokoto', 'Zamfara'], 
    base: 4000, 
    perItem: 1500 
  }
};

// Order status enum
const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
};

// Admin roles enum
const ADMIN_ROLES = {
  SUPER_ADMIN: 'super_admin',
  MANAGER: 'manager',
  FULFILLMENT: 'fulfillment'
};

// Coupon discount types
const DISCOUNT_TYPES = {
  PERCENTAGE: 'percentage',
  FIXED: 'fixed'
};

module.exports = {
  NIGERIAN_STATES,
  SHIPPING_RATES,
  ORDER_STATUS,
  ADMIN_ROLES,
  DISCOUNT_TYPES
};
