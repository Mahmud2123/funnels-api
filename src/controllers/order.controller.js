
"use strict";

const orderService = require('../services/order.service');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

/**
 * Create new POD order
 * POST /api/v1/orders
 */
const createOrder = asyncHandler(async (req, res) => {
  const orderData = req.validatedBody || req.body;
  
  const order = await orderService.createOrder(orderData);

  res.status(201).json({
    status: 'success',
    message: 'Order placed successfully',
    data: {
      order: {
        id: order.id,
        customerName: order.customer_name,
        phoneNumber: order.phone_number,
        state: order.state,
        status: order.status,
        quantity: order.quantity,
        ...order.formatted,
        createdAt: order.created_at
      }
    }
  });
});

/**
 * Get order by ID (public with phone verification or admin)
 * GET /api/v1/orders/:id
 */
const getOrder = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const { phone } = req.validatedQuery || req.query;

  // If admin, no phone needed. Otherwise phone required for verification
  const isAdmin = req.user?.role === 'super_admin' || req.user?.role === 'manager';
  const order = await orderService.getOrder(id, isAdmin ? null : phone);

  res.status(200).json({
    status: 'success',
    data: { order }
  });
});

/**
 * List all orders (admin only)
 * GET /api/v1/orders
 */
const listOrders = asyncHandler(async (req, res) => {
  const filters = req.validatedQuery || req.query;
  const result = await orderService.listOrders(filters);

  res.status(200).json({
    status: 'success',
    results: result.data.length,
    data: {
      orders: result.data,
      pagination: result.pagination
    }
  });
});

/**
 * Update order status (admin only)
 * PATCH /api/v1/orders/:id/status
 */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const updateData = req.validatedBody || req.body;

  const order = await orderService.updateOrderStatus(id, updateData);

  res.status(200).json({
    status: 'success',
    message: 'Order status updated successfully',
    data: { order }
  });
});

/**
 * Get order statistics (admin only)
 * GET /api/v1/orders/stats
 */
const getOrderStats = asyncHandler(async (req, res) => {
  const stats = await orderService.getOrderStats();

  res.status(200).json({
    status: 'success',
    data: { stats }
  });
});

module.exports = {
  createOrder,
  getOrder,
  listOrders,
  updateOrderStatus,
  getOrderStats
};
