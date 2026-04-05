"use strict";

const nodemailer = require("nodemailer");
const { formatMoney } = require("../utils/helpers");

// ─── Transporter Setup ────────────────────────────────────────────────────────

/**
 * Lazily-initialised transporter. Returns null if email is not configured
 * so the app doesn't crash on environments without email credentials.
 */
let _transporter = null;

const getTransporter = () => {
  if (_transporter) return _transporter;

  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;

  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    if (process.env.NODE_ENV === "production") {
      console.warn("⚠️  Email not configured — receipts will be skipped.");
    }
    return null;
  }

  _transporter = nodemailer.createTransport({
    host:   EMAIL_HOST,
    port:   Number(EMAIL_PORT) || 587,
    secure: Number(EMAIL_PORT) === 465,  // true for port 465, false otherwise
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });

  return _transporter;
};

// ─── Order Confirmation Email ─────────────────────────────────────────────────

/**
 * Sends an HTML order confirmation email to the customer.
 * Silently skips if email is not configured or customer has no email.
 *
 * @param {Object} order  Full order object from Supabase
 */
const sendOrderConfirmation = async (order) => {
  if (!order.email) return;  // customer didn't provide email

  const transporter = getTransporter();
  if (!transporter) return;  // email not configured

  const storeName    = process.env.STORE_NAME    || "Our Store";
  const fromAddress  = process.env.EMAIL_FROM    || process.env.EMAIL_USER;
  const supportEmail = process.env.SUPPORT_EMAIL || process.env.EMAIL_USER;

  const html = buildOrderConfirmationHTML({
    order,
    storeName,
    supportEmail,
  });

  try {
    await transporter.sendMail({
      from:    `"${storeName}" <${fromAddress}>`,
      to:      order.email,
      subject: `✅ Order Confirmed — ${storeName} (#${order.id.slice(0, 8).toUpperCase()})`,
      html,
    });

    if (process.env.NODE_ENV !== "production") {
      console.log(`📧 Confirmation email sent to ${order.email}`);
    }
  } catch (err) {
    // Email failures must NOT break the order flow — log and continue
    console.error("Email send failed (non-fatal):", err.message);
  }
};

// ─── Admin New Order Notification ─────────────────────────────────────────────

/**
 * Sends a plain-text notification to the store admin when a new order arrives.
 */
const sendAdminOrderNotification = async (order) => {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;

  const transporter = getTransporter();
  if (!transporter) return;

  const storeName   = process.env.STORE_NAME || "Your Store";
  const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER;

  try {
    await transporter.sendMail({
      from:    `"${storeName} Bot" <${fromAddress}>`,
      to:      adminEmail,
      subject: `🛍️ New Order from ${order.customer_name}`,
      text: [
        `NEW ORDER RECEIVED`,
        ``,
        `Order ID : ${order.id}`,
        `Customer : ${order.customer_name}`,
        `Phone    : ${order.phone_number}`,
        `Email    : ${order.email || "—"}`,
        `Variant  : ${order.product_variant || "Standard"}`,
        `Qty      : ${order.quantity}`,
        `Address  : ${order.delivery_address}, ${order.state}`,
        `Shipping : ₦${formatMoney(order.shipping_fee)}`,
        `Total    : ₦${formatMoney(order.total_price)}`,
        ``,
        `Log in to the admin dashboard to confirm this order.`,
      ].join("\n"),
    });
  } catch (err) {
    console.error("Admin notification email failed (non-fatal):", err.message);
  }
};

// ─── HTML Template ────────────────────────────────────────────────────────────

const buildOrderConfirmationHTML = ({ order, storeName, supportEmail }) => {
  const orderId = order.id.slice(0, 8).toUpperCase();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Order Confirmation</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 0; color: #333; }
    .wrapper { max-width: 560px; margin: 32px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header  { background: #1a1a2e; color: #fff; padding: 28px 32px; text-align: center; }
    .header h1 { margin: 0; font-size: 22px; }
    .header p  { margin: 6px 0 0; font-size: 14px; opacity: 0.8; }
    .body    { padding: 28px 32px; }
    .body h2 { font-size: 18px; margin: 0 0 8px; }
    .table   { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
    .table td { padding: 10px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
    .table td:first-child { color: #777; width: 40%; }
    .total-row td { font-weight: bold; font-size: 16px; border-bottom: none; padding-top: 14px; }
    .badge   { display: inline-block; background: #e8f5e9; color: #2e7d32; padding: 4px 10px; border-radius: 12px; font-size: 13px; font-weight: bold; text-transform: uppercase; }
    .footer  { background: #f9f9f9; padding: 18px 32px; text-align: center; font-size: 13px; color: #999; border-top: 1px solid #eee; }
    .footer a { color: #1a1a2e; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>${storeName}</h1>
      <p>Order Confirmation</p>
    </div>
    <div class="body">
      <h2>Hi ${order.customer_name} 👋</h2>
      <p>Your order has been received and is being processed. Here's your summary:</p>
      <p>Status: <span class="badge">${order.order_status}</span></p>

      <table class="table">
        <tr><td>Order ID</td>   <td>#${orderId}</td></tr>
        <tr><td>Product</td>    <td>${order.product_variant || "Standard"}</td></tr>
        <tr><td>Quantity</td>   <td>${order.quantity}</td></tr>
        <tr><td>Delivery To</td><td>${order.delivery_address}, ${order.state}</td></tr>
        <tr><td>Phone</td>      <td>${order.phone_number}</td></tr>
        <tr><td>Shipping</td>   <td>₦${formatMoney(order.shipping_fee)}</td></tr>
        <tr class="total-row">
          <td>Total</td>
          <td>₦${formatMoney(order.total_price)}</td>
        </tr>
      </table>

      <p style="font-size:14px; color:#555;">
        We'll contact you via WhatsApp or phone to confirm your delivery details.
        If you have any questions, reply to this email or reach out via WhatsApp.
      </p>
    </div>
    <div class="footer">
      <p>Questions? <a href="mailto:${supportEmail}">${supportEmail}</a></p>
      <p style="margin-top:6px; font-size:12px;">© ${new Date().getFullYear()} ${storeName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
};

module.exports = { sendOrderConfirmation, sendAdminOrderNotification };