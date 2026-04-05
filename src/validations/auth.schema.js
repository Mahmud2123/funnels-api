
"use strict";

const { z } = require('zod');

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters')
});

const adminCreateSchema = z.object({
  email: z.string().email(),
  password: z.string().min(12, 'Admin password must be at least 12 characters'),
  role: z.enum(['super_admin', 'manager', 'fulfillment'])
});

module.exports = { loginSchema, adminCreateSchema };