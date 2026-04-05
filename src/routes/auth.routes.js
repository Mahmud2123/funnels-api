

"use strict";

const express = require('express');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const { validate } = require('../middleware/validator');
const { loginSchema, adminCreateSchema } = require('../validations/auth.schema');
const { requireAuth, requireRole } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// Public routes
router.post('/login', 
  authLimiter,
  validate({ body: loginSchema }), 
  authController.login
);

// Protected routes
router.get('/me', requireAuth, authController.getMe);
router.post('/logout', requireAuth, authController.logout);

// Super admin only
router.post('/create-admin', 
  requireAuth, 
  requireRole('super_admin'), 
  validate({ body: adminCreateSchema }), 
  authController.createAdmin
);

module.exports = router;
