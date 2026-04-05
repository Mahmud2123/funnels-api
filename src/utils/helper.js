"use strict";

// ─── Shipping Fee Table ───────────────────────────────────────────────────────
// Scale-ready: add or adjust states here without touching service logic.
// Fees are in Naira (₦).

const SHIPPING_FEES = {
  Lagos:        1500,
  Abuja:        1500,
  FCT:          1500,
  Ogun:         2000,
  Oyo:          2000,
  Osun:         2000,
  Ekiti:        2000,
  Ondo:         2000,
  Edo:          2500,
  Delta:        2500,
  "Rivers":     2500,
  "Cross River":2500,
  "Akwa Ibom":  2500,
  Bayelsa:      3000,
  Enugu:        2500,
  Anambra:      2500,
  Imo:          2500,
  Abia:         2500,
  Ebonyi:       3000,
  Benue:        3000,
  Kogi:         3000,
  Kwara:        2500,
  Nasarawa:     2500,
  Plateau:      3000,
  Niger:        3000,
  Kano:         3000,
  Kaduna:       3000,
  Katsina:      3500,
  Kebbi:        3500,
  Sokoto:       3500,
  Zamfara:      3500,
  Jigawa:       3500,
  Borno:        4000,
  Yobe:         4000,
  Gombe:        3500,
  Adamawa:      4000,
  Taraba:       4000,
  Bauchi:       3500,
};

const DEFAULT_SHIPPING_FEE = 3000; // Fallback for any unlisted state

/**
 * Returns the shipping fee for a given state.
 * @param {string} state
 * @returns {number} fee in Naira
 */
const getShippingFee = (state) => {
  return SHIPPING_FEES[state] ?? DEFAULT_SHIPPING_FEE;
};

// ─── Pricing Calculator ───────────────────────────────────────────────────────

/**
 * Calculates total price.
 * Scale-ready: add discount codes, bulk pricing, or variant pricing here.
 *
 * @param {{
 *   quantity: number,
 *   state: string,
 *   discountAmount?: number,
 * }} params
 * @returns {{ unitPrice: number, shippingFee: number, discountAmount: number, totalPrice: number }}
 */
const calculatePricing = ({ quantity, state, discountAmount = 0 }) => {
  const unitPrice    = Number(process.env.PRODUCT_BASE_PRICE) || 15000;
  const shippingFee  = getShippingFee(state);
  const subtotal     = unitPrice * quantity;
  const totalPrice   = Math.max(0, subtotal + shippingFee - discountAmount);

  return {
    unitPrice,
    shippingFee,
    discountAmount,
    totalPrice,
  };
};

// ─── WhatsApp URL Generator ───────────────────────────────────────────────────

/**
 * Generates a wa.me URL that opens a pre-filled WhatsApp chat with the customer.
 * Admin clicks it → WhatsApp opens with the message ready to send.
 *
 * @param {Object} order  - Full order object from the database
 * @returns {string}      - WhatsApp deep-link URL
 */
const generateCustomerWhatsAppURL = (order) => {
  const phone = normalisePhone(order.phone_number);

  const message = [
    `Hello ${order.customer_name} 👋`,
    ``,
    `Thank you for your order! Here's a summary:`,
    ``,
    `🛍️  *Order Details*`,
    `• Product: ${order.product_variant || "Standard"}`,
    `• Quantity: ${order.quantity}`,
    `• Delivery Address: ${order.delivery_address}, ${order.state}`,
    `• Total: ₦${formatMoney(order.total_price)}`,
    ``,
    `Your order is currently *${order.order_status.toUpperCase()}*.`,
    `We'll keep you updated. Thank you for choosing us! 🙏`,
  ].join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};

/**
 * Generates a wa.me URL for the admin to receive order notifications.
 * Can be triggered from the frontend after a successful order.
 *
 * @param {Object} order
 * @returns {string}
 */
const generateAdminNotificationURL = (order) => {
  const adminPhone = process.env.ADMIN_WHATSAPP_NUMBER;
  if (!adminPhone) return null;

  const message = [
    `🔔 *NEW ORDER RECEIVED*`,
    ``,
    `👤 Name: ${order.customer_name}`,
    `📞 Phone: ${order.phone_number}`,
    `📦 Variant: ${order.product_variant || "Standard"}`,
    `🔢 Qty: ${order.quantity}`,
    `📍 Address: ${order.delivery_address}, ${order.state}`,
    `💰 Total: ₦${formatMoney(order.total_price)}`,
    `🆔 Order ID: ${order.id}`,
    ``,
    `Reply to confirm this order.`,
  ].join("\n");

  return `https://wa.me/${adminPhone}?text=${encodeURIComponent(message)}`;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Normalises a Nigerian phone number to international format without '+'.
 * 08012345678 → 2348012345678
 * +2348012345678 → 2348012345678
 */
const normalisePhone = (phone) => {
  const cleaned = phone.replace(/\s+/g, "").replace(/^\+/, "");
  if (cleaned.startsWith("0")) return `234${cleaned.slice(1)}`;
  return cleaned;
};

/**
 * Formats a number as money string with commas.
 * 15000 → "15,000.00"
 */
const formatMoney = (amount) => {
  return Number(amount).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

module.exports = {
  getShippingFee,
  calculatePricing,
  generateCustomerWhatsAppURL,
  generateAdminNotificationURL,
  normalisePhone,
  formatMoney,
};