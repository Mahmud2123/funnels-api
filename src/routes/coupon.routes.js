
"use strict";

const express = require('express');
const router = express.Router();

const couponController = require('../controllers/coupon.controller');
const { validate } = require('../middleware/validator');
const { couponSchema, validateCouponSchema } = require('../validations/coupon.schema');
const { requireAuth, requireRole } = require('../middleware/auth');
const { couponLimiter, apiLimiter } = require('../middleware/rateLimiter');

// Public routes
router.post('/validate', 
  couponLimiter,
  validate({ body: validateCouponSchema }), 
  couponController.validateCoupon
);

// Admin only routes
router.get('/', 
  requireAuth, 
  requireRole('super_admin', 'manager'),
  apiLimiter,
  couponController.getAllCoupons
);

router.post('/', 
  requireAuth, 
  requireRole('super_admin', 'manager'),
  validate({ body: couponSchema }),
  couponController.createCoupon
);

router.patch('/:code/deactivate', 
  requireAuth, 
  requireRole('super_admin', 'manager'),
  couponController.updateStatus
);

module.exports = router;
