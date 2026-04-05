
"use strict";

const express = require('express');
const router = express.Router();

const orderController = require('../controllers/order.controller');
const { validate } = require('../middleware/validator');
const { orderSchema, orderStatusUpdateSchema, orderQuerySchema } = require('../validations/order.schema');
const { requireAuth, requireRole } = require('../middleware/auth');
const { orderLimiter, apiLimiter } = require('../middleware/rateLimiter');

// Public routes (rate limited for order creation)
router.post('/', 
  orderLimiter,
  validate({ body: orderSchema }), 
  orderController.createOrder 
);


router.get('/:id', 
  apiLimiter,
  validate({ 
    params: require('zod').z.object({ id: require('zod').z.string().uuid() }),
    query: require('zod').z.object({ phone: require('zod').z.string().optional() })
  }),
  orderController.getOrder
);

// Admin only routes
router.get('/', 
  requireAuth, 
  requireRole('super_admin', 'manager', 'fulfillment'),
  validate({ query: orderQuerySchema }),
  orderController.listOrders 
);

router.get('/stats/dashboard', 
  requireAuth, 
  requireRole('super_admin', 'manager'),
  orderController.getOrderStats
);

router.patch('/:id/status', 
  requireAuth, 
  requireRole('super_admin', 'manager', 'fulfillment'),
  validate({ 
    params: require('zod').z.object({ id: require('zod').z.string().uuid() }),
    body: orderStatusUpdateSchema 
  }),
  orderController.updateOrderStatus
);

module.exports = router;
