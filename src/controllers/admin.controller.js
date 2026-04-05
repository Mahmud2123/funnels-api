

"use strict";

const { supabaseAdmin } = require('../config/database');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

/**
 * Get dashboard statistics
 * GET /api/v1/admin/dashboard
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const orderService = require('../services/order.service');
  
  const [orderStats, recentOrders] = await Promise.all([
    orderService.getOrderStats(),
    orderService.listOrders({ page: 1, limit: 5 })
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      stats: orderStats,
      recentOrders: recentOrders.data
    }
  });
});

/**
 * List all admins (super admin only)
 * GET /api/v1/admin/admins
 */
const listAdmins = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('admins')
    .select('id, email, role, is_active, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;

  res.status(200).json({
    status: 'success',
    results: data.length,
    data: { admins: data }
  });
});

/**
 * Deactivate admin account (super admin only)
 * PATCH /api/v1/admin/admins/:id/deactivate
 */
const deactivateAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Prevent self-deactivation
  if (id === req.user.id) {
    throw new AppError('Cannot deactivate your own account', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('admins')
    .update({ is_active: false })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  res.status(200).json({
    status: 'success',
    message: 'Admin account deactivated',
    data: { admin: data }
  });
});

/**
 * Reactivate admin account (super admin only)
 * PATCH /api/v1/admin/admins/:id/activate
 */
const activateAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('admins')
    .update({ is_active: true })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  res.status(200).json({
    status: 'success',
    message: 'Admin account activated',
    data: { admin: data }
  });
});

module.exports = {
  getDashboardStats,
  listAdmins,
  deactivateAdmin,
  activateAdmin
};
