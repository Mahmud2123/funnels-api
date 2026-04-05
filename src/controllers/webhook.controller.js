"use strict";

const crypto = require("crypto");
const supabase = require("../config/supabase");
const { AppError } = require("../middleware/errorHandler");
const { sendOrderConfirmation, sendAdminOrderNotification } = require("../services/email.service");

// ─── Signature Verification Middleware ───────────────────────────────────────

/**
 * Verifies the X-Paystack-Signature header.
 * MUST be used on the raw body — before express.json() parses it.
 * Mounted separately in server.js using express.raw().
 */
const verifyPaystackSignature = (req, res, next) => {
  const secret    = process.env.PAYSTACK_SECRET_KEY;
  const signature = req.headers["x-paystack-signature"];

  if (!secret) {
    return next(new AppError("Paystack secret key not configured.", 500));
  }

  if (!signature) {
    return next(new AppError("Missing Paystack signature header.", 400));
  }

  const hash = crypto
    .createHmac("sha512", secret)
    .update(req.body)           // req.body is raw Buffer here (express.raw())
    .digest("hex");

  if (hash !== signature) {
    return next(new AppError("Invalid Paystack signature. Request rejected.", 401));
  }

  // Signature valid — parse the body for downstream handlers
  try {
    req.paystackEvent = JSON.parse(req.body.toString("utf8"));
  } catch {
    return next(new AppError("Malformed Paystack payload.", 400));
  }

  next();
};

// ─── Webhook Handler ──────────────────────────────────────────────────────────

/**
 * POST /api/v1/webhooks/paystack
 *
 * Paystack sends events like:
 *   - charge.success       → payment succeeded
 *   - charge.failed        → payment failed
 *   - transfer.success     → refund/payout confirmed
 *
 * We only act on `charge.success` here.
 */
const handlePaystackWebhook = async (req, res, next) => {
  // Acknowledge immediately — Paystack requires a 200 within 5 seconds
  res.status(200).json({ received: true });

  const event = req.paystackEvent;

  try {
    if (event.event === "charge.success") {
      await handleChargeSuccess(event.data);
    }
    // Add more event handlers here as needed:
    // if (event.event === "charge.failed") { ... }
    // if (event.event === "transfer.success") { ... }
  } catch (err) {
    // Don't crash — just log. We already responded 200 to Paystack.
    console.error("Webhook processing error:", err.message);
  }
};

// ─── charge.success Handler ───────────────────────────────────────────────────

/**
 * Called when Paystack confirms a successful payment.
 *
 * Flow:
 *  1. Find the order by the reference stored in `metadata.order_id`
 *  2. Verify the amount paid matches the order total
 *  3. Update order status to "confirmed"
 *  4. Fire confirmation email + admin notification
 */
const handleChargeSuccess = async (data) => {
  const { reference, amount, metadata, currency } = data;

  // We store the order UUID in Paystack's metadata during payment init
  const orderId = metadata?.order_id;

  if (!orderId) {
    console.warn("Paystack charge.success: missing order_id in metadata. Ref:", reference);
    return;
  }

  // 1. Fetch the order
  const { data: order, error: fetchError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (fetchError || !order) {
    console.error(`Webhook: Order '${orderId}' not found. Ref: ${reference}`);
    return;
  }

  // 2. Idempotency guard — don't re-process an already confirmed order
  if (order.order_status !== "pending") {
    console.log(`Webhook: Order '${orderId}' already processed (${order.order_status}). Skipping.`);
    return;
  }

  // 3. Amount verification (Paystack sends in kobo — 100 kobo = ₦1)
  const paidNaira    = amount / 100;
  const expectedNaira = Number(order.total_price);

  if (Math.abs(paidNaira - expectedNaira) > 1) {    // ₦1 tolerance for rounding
    console.error(
      `Webhook: Amount mismatch on order '${orderId}'. ` +
      `Paid: ₦${paidNaira}, Expected: ₦${expectedNaira}. Ref: ${reference}`
    );
    // Flag for manual review rather than auto-confirming
    await supabase.from("orders").update({
      notes: `[PAYMENT MISMATCH] Paystack ref: ${reference} | Paid: ₦${paidNaira} | Expected: ₦${expectedNaira}`,
    }).eq("id", orderId);
    return;
  }

  // 4. Update order status to confirmed
  const { data: updated, error: updateError } = await supabase
    .from("orders")
    .update({
      order_status: "confirmed",
      notes: order.notes
        ? `${order.notes} | Paystack ref: ${reference}`
        : `Paystack ref: ${reference}`,
    })
    .eq("id", orderId)
    .select()
    .single();

  if (updateError) {
    console.error("Webhook: Failed to update order status:", updateError.message);
    return;
  }

  console.log(`✅ Webhook: Order '${orderId}' confirmed via Paystack (${reference})`);

  // 5. Fire emails (non-blocking)
  await Promise.allSettled([
    sendOrderConfirmation(updated),
    sendAdminOrderNotification(updated),
  ]);
};

module.exports = { verifyPaystackSignature, handlePaystackWebhook };