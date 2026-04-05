
"use strict";

const { supabase, supabaseAdmin } = require('../config/database');
const { DISCOUNT_TYPES } = require('../config/constants');
const AppError = require('../utils/AppError');

/**
 * Validate and apply coupon
 * @param {string} code - Coupon code
 * @param {number} orderAmount - Current order subtotal
 * @returns {Object} Discount details
 */
const validateAndApplyCoupon = async (code, orderAmount) => {
  if (!code) return { valid: false, discount: 0 };

  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', code.toUpperCase())
    .eq('is_active', true)
    .single();

  if (error || !coupon) {
    throw new AppError('Invalid or expired coupon code', 400);
  }

  // Check expiry
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    throw new AppError('This coupon has expired', 400);
  }

  // Check minimum order amount
  if (orderAmount < coupon.min_order_amount) {
    throw new AppError(
      `Minimum order amount of ₦${coupon.min_order_amount} required for this coupon`,
      400
    );
  }

  // Check max uses
  if (coupon.max_uses && coupon.uses_count >= coupon.max_uses) {
    throw new AppError('This coupon has reached its usage limit', 400);
  }

  // Calculate discount
  let discountAmount = 0;
  if (coupon.discount_type === DISCOUNT_TYPES.PERCENTAGE) {
    discountAmount = (orderAmount * coupon.discount_value) / 100;
  } else {
    discountAmount = coupon.discount_value;
  }

  // Ensure discount doesn't exceed order amount
  discountAmount = Math.min(discountAmount, orderAmount);

  return {
    valid: true,
    couponId: coupon.id,
    code: coupon.code,
    discountType: coupon.discount_type,
    discountValue: coupon.discount_value,
    discountAmount: Math.round(discountAmount * 100) / 100,
    finalAmount: orderAmount - discountAmount
  };
};

/**
 * Increment coupon usage (should be called within transaction)
 * @param {string} code - Coupon code
 */
const incrementCouponUsage = async (code) => {
  if (!supabaseAdmin) {
    throw new AppError('Service role key required for this operation', 500);
  }

  const { error } = await supabaseAdmin.rpc('increment_coupon_usage', {
    p_code: code.toUpperCase()
  });

  if (error) {
    console.error('Failed to increment coupon usage:', error);
    // Don't throw - order should still go through
  }
};

/**
 * Create new coupon (admin only)
 */
const createCoupon = async (couponData) => {
  const { data, error } = await supabase
    .from('coupons')
    .insert([{
      ...couponData,
      code: couponData.code.toUpperCase(),
      uses_count: 0
    }])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Coupon code already exists', 409);
    }
    throw new AppError('Failed to create coupon', 500);
  }

  return data;
};

module.exports = {
  validateAndApplyCoupon,
  incrementCouponUsage,
  createCoupon
};

