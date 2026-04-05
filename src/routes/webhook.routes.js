"use strict";

const { Router } = require("express");
const {
  verifyPaystackSignature,
  handlePaystackWebhook,
} = require("../controllers/webhook.controller");

const router = Router();

/**
 * POST /api/v1/webhooks/paystack
 *
 * ⚠️  This route uses express.raw() — it MUST be mounted BEFORE
 *    express.json() processes the body. See server.js for mount order.
 *
 * The verifyPaystackSignature middleware:
 *  - Validates X-Paystack-Signature against PAYSTACK_SECRET_KEY
 *  - Parses body to req.paystackEvent on success
 *  - Returns 401 on tampered requests
 */
router.post(
  "/paystack",
  verifyPaystackSignature,
  handlePaystackWebhook
);

module.exports = router;