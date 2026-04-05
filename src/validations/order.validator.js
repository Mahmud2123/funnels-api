
"use strict";

const { z } = require('zod');
const { NIGERIAN_STATES } = require('../config/constants');

// Nigerian phone regex patterns
const phoneRegex = /^(\+?234|0)[7-9][0-1][0-9]{8}$/;

const orderSchema = z.object({
  customer_name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters')
    .trim(),
    
  phone_number: z.string()
    .regex(phoneRegex, 'Invalid Nigerian phone number. Use format: 08012345678 or +2348012345678'),
    
  delivery_address: z.string()
    .min(10, 'Address must be at least 10 characters')
    .max(500, 'Address must not exceed 500 characters')
    .trim(),
    
  state: z.string()
    .refine(
      (val) => NIGERIAN_STATES.includes(val),
      (val) => ({ message: `${val} is not a valid Nigerian state` })
    ),
    
  product_id: z.string().uuid('Invalid product ID format'),
  
  variant_label: z.string()
    .min(1, 'Variant label is required')
    .max(100, 'Variant label too long')
    .optional(),
    
  quantity: z.number()
    .int('Quantity must be a whole number')
    .min(1, 'Minimum quantity is 1')
    .max(50, 'Maximum quantity per order is 50'),
    
  coupon_code: z.string()
    .toUpperCase()
    .min(3, 'Coupon code too short')
    .max(20, 'Coupon code too long')
    .optional()
    .nullable(),
    
  notes: z.string()
    .max(1000, 'Notes must not exceed 1000 characters')
    .optional()
    .nullable()
});

const orderStatusUpdateSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']),
  tracking_number: z.string().max(100).optional(),
  notes: z.string().max(1000).optional()
});

const orderQuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  status: z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']).optional(),
  phone: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional()
});

module.exports = {
  orderSchema,
  orderStatusUpdateSchema,
  orderQuerySchema
};





