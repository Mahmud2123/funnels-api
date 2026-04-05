"use strict";

const { z } = require("zod");

const validateCouponSchema = z.object({
  code:           z.string().trim().min(1, "Coupon code is required").max(50),
  order_subtotal: z.number({ invalid_type_error: "order_subtotal must be a number" }).min(1),
});

const createCouponSchema = z.object({
  code: z
    .string().trim().min(2).max(50)
    .regex(/^[A-Z0-9_\-]+$/i, "Code may only contain letters, numbers, underscores, and hyphens"),
  description:      z.string().trim().max(200).optional(),
  discount_type:    z.enum(["percentage", "fixed"]),
  discount_value:   z.number().positive(),
  min_order_amount: z.number().min(0).default(0),
  max_uses:         z.number().int().positive().optional().nullable(),
  expires_at:       z.string().datetime({ offset: true }).optional().nullable(),
  is_active:        z.boolean().default(true),
}).refine((d) => {
  if (d.discount_type === "percentage" && d.discount_value > 100) {
    return false;
  }
  return true;
}, { message: "Percentage discount cannot exceed 100%", path: ["discount_value"] });

module.exports = { validateCouponSchema, createCouponSchema };