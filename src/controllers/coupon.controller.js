"use strict";

const couponService = require("../services/coupon.service"); // Path to the file you shared

/**
 * Validates a coupon for the frontend checkout process
 */
exports.validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    
    const result = await couponService.validateCoupon(code, subtotal);

    res.status(200).json({
      status: "success",
      data: {
        discountAmount: result.discountAmount,
        summary: result.summary,
        code: result.coupon.code
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Get all coupons
 */
exports.getAllCoupons = async (req, res, next) => {
  try {
    const coupons = await couponService.listCoupons();
    res.status(200).json({
      status: "success",
      results: coupons.length,
      data: { coupons }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Create new coupon
 */
exports.createCoupon = async (req, res, next) => {
  try {
    const newCoupon = await couponService.createCoupon(req.body);
    res.status(201).json({
      status: "success",
      data: { coupon: newCoupon }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Activate/Deactivate coupon
 */
exports.updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    
    const updatedCoupon = await couponService.toggleCoupon(id, is_active);
    res.status(200).json({
      status: "success",
      data: { coupon: updatedCoupon }
    });
  } catch (error) {
    next(error);
  }
};