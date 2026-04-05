

"use strict";

const { z } = require('zod');

const productSchema = z.object({
  name: z.string()
    .min(2, 'Product name must be at least 2 characters')
    .max(200, 'Product name must not exceed 200 characters'),
    
  slug: z.string()
    .min(2, 'Slug must be at least 2 characters')
    .max(200, 'Slug must not exceed 200 characters')
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
    
  description: z.string()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must not exceed 5000 characters'),
    
  base_price: z.number()
    .positive('Base price must be positive')
    .max(10000000, 'Base price exceeds maximum allowed'),
    
  is_active: z.boolean().default(true)
});

const productVariantSchema = z.object({
  product_id: z.string().uuid(),
  label: z.string().min(1).max(100),
  price_modifier: z.number().default(0),
  is_active: z.boolean().default(true)
});

module.exports = { productSchema, productVariantSchema };