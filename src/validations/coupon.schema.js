
"use strict";

const { z } = require('zod');

const couponSchema = z.object({
  code: z.string()
    .toUpperCase()
    .min(3, 'Coupon code must be at least 3 characters')
    .max(20, 'Coupon code must not exceed 20 characters')
    .regex(/^[A-Z0-9_-]+$/, 'Coupon code must contain only letters, numbers, hyphens, and underscores'),
    
  discount_type: z.enum(['percentage', 'fixed']),
  
  discount_value: z.number()
    .positive('Discount value must be positive')
    .refine(
      (val, ctx) => {
        if (ctx.parent.discount_type === 'percentage' && val > 100) {
          return false;
        }
        return true;
      },
      { message: 'Percentage discount cannot exceed 100%' }
    ),
    
  min_order_amount: z.number()
    .nonnegative('Minimum order amount cannot be negative')
    .default(0),
    
  max_uses: z.number()
    .int('Max uses must be a whole number')
    .positive('Max uses must be positive')
    .optional(),
    
  expires_at: z.string()
    .datetime('Invalid date format')
    .optional(),
    
  is_active: z.boolean().default(true)
});

const validateCouponSchema = z.object({
  code: z.string().toUpperCase().min(3),
  order_amount: z.number().positive()
});

module.exports = { couponSchema, validateCouponSchema };