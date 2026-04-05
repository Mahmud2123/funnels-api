

"use strict";

const express = require('express');
const router = express.Router();

const productController = require('../controllers/product.controller');
const { validate } = require('../middleware/validator');
const { productSchema, productVariantSchema } = require('../validations/product.schema');
const { requireAuth, requireRole } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// Public routes
router.get('/', apiLimiter, productController.listProducts);
router.get('/:identifier', apiLimiter, productController.getProduct);

// Admin only routes
router.post('/', 
  requireAuth, 
  requireRole('super_admin', 'manager'),
  validate({ body: productSchema }),
  productController.createProduct
);

router.post('/:id/variants', 
  requireAuth, 
  requireRole('super_admin', 'manager'),
  validate({ body: productVariantSchema }),
  productController.addVariant
);

module.exports = router;
