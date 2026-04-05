"use strict";

const { supabase, supabaseAdmin } = require('../config/database');
const { ORDER_STATUS } = require('../config/constants');
const { validateNigerianPhone } = require('../utils/phoneValidator');
const { formatNaira } = require('../utils/currency');
const productService = require('./product.service');
const couponService = require('./coupon.service');
const shippingService = require('./shipping.service');
const AppError = require('../utils/AppError');

/**
 * Create new POD order with full validation and calculation
 * @param {Object} orderData 
 */
const createOrder = async (orderData) => {
  const { 
    customer_name, 
    phone_number, 
    delivery_address, 
    state, 
    product_id, 
    variant_label, 
    quantity, 
    coupon_code, 
    notes 
  } = orderData;

  // 1. Validate phone number
  const phoneValidation = validateNigerianPhone(phone_number);
  if (!phoneValidation.isValid) {
    throw new AppError(phoneValidation.error, 400);
  }

  // 2. Get product and calculate price
  const product = await productService.getProduct(product_id);
  const { finalPrice } = productService.calculatePrice(product, variant_label);

  // 3. Calculate subtotal
  const subtotal = finalPrice * quantity;

  // 4. Validate and apply coupon
  let couponDetails = { valid: false, discountAmount: 0 };
  if (coupon_code) {
    couponDetails = await couponService.validateAndApplyCoupon(coupon_code, subtotal);
  }

  // 5. Calculate shipping
  const shippingFee = shippingService.calculateShippingFee(state, quantity);

  // 6. Calculate total
  const totalAmount = subtotal - couponDetails.discountAmount + shippingFee;

  // 7. Prepare order object
  const order = {
    customer_name: customer_name.trim(),
    phone_number: phoneValidation.normalized,
    delivery_address: delivery_address.trim(),
    state,
    product_id,
    variant_label: variant_label || null,
    quantity,
    subtotal,
    discount_amount: couponDetails.discountAmount,
    shipping_fee: shippingFee,
    total_amount: totalAmount,
    status: ORDER_STATUS.PENDING,
    coupon_code: coupon_code?.toUpperCase() || null,
    notes: notes || null
  };

  // 8. Save order using service role to bypass RLS for public orders
  if (!supabaseAdmin) {
    throw new AppError('Service role key required for order creation', 500);
  }

  const { data: savedOrder, error: orderError } = await supabaseAdmin
    .from('orders')
    .insert([order])
    .select()
    .single();

  if (orderError) {
    console.error('Order creation error:', orderError);
    throw new AppError('Failed to create order. Please try again.', 500);
  }

  // 9. Increment coupon usage if applicable
  if (couponDetails.valid && coupon_code) {
    await couponService.incrementCouponUsage(coupon_code);
  }

  // 10. Return formatted response
  return {
    ...savedOrder,
    formatted: {
      subtotal: formatNaira(subtotal),
      discount: formatNaira(couponDetails.discountAmount),
      shipping: formatNaira(shippingFee),
      total: formatNaira(totalAmount)
    }
  };
};

/**
 * Get order by ID
 */
const getOrder = async (orderId, phone = null) => {
    let query = supabase
      .from('orders')
      .select(`*, products:product_id (name, slug, base_price)`)
      .eq('id', orderId);
  
    if (phone) {
      const phoneValidation = validateNigerianPhone(phone);
      // Try to match BOTH the raw input and the normalized version
      const searchTerms = [phone];
      if (phoneValidation.isValid) {
        searchTerms.push(phoneValidation.normalized);
      }
      
      // This creates an "IN" query: phone_number IN ('0803...', '+234803...')
      query = query.in('phone_number', searchTerms);
    }
  
    const { data, error } = await query.single();
    
  if (error || !data) {
    throw new AppError('Order not found', 404);
  }

  return {
    ...data,
    formatted: {
      subtotal: formatNaira(data.subtotal),
      discount: formatNaira(data.discount_amount),
      shipping: formatNaira(data.shipping_fee),
      total: formatNaira(data.total_amount)
    }
  };
};

/**
 * Update order status (admin only)
 */
const updateOrderStatus = async (orderId, updateData) => {
  const { status, tracking_number, notes } = updateData;

  const updatePayload = {
    status,
    updated_at: new Date().toISOString()
  };

  if (tracking_number) updatePayload.tracking_number = tracking_number;
  if (notes) updatePayload.notes = notes;

  const { data, error } = await supabaseAdmin
    .from('orders')
    .update(updatePayload)
    .eq('id', orderId)
    .select()
    .single();

  if (error) {
    throw new AppError('Failed to update order', 500);
  }

  return data;
};

/**
 * List orders with filters (admin only)
 */
const listOrders = async (filters = {}) => {
  const { page = 1, limit = 20, status, phone, startDate, endDate } = filters;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabaseAdmin
    .from('orders')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status) query = query.eq('status', status);
  if (phone) {
    const phoneValidation = validateNigerianPhone(phone);
    if (phoneValidation.isValid) {
      query = query.eq('phone_number', phoneValidation.normalized);
    }
  }
  if (startDate) query = query.gte('created_at', startDate);
  if (endDate) query = query.lte('created_at', endDate);

  const { data, error, count } = await query;

  if (error) {
    throw new AppError('Failed to fetch orders', 500);
  }

  return {
    data,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit)
    }
  };
};

/**
 * Get order statistics
 */
const getOrderStats = async () => {
  const { data, error } = await supabaseAdmin
    .rpc('get_order_statistics');

  if (error) {
    // Fallback to manual calculation
    const { data: orders } = await supabaseAdmin
      .from('orders')
      .select('status, total_amount');

    const stats = {
      total: orders?.length || 0,
      pending: orders?.filter(o => o.status === 'pending').length || 0,
      confirmed: orders?.filter(o => o.status === 'confirmed').length || 0,
      shipped: orders?.filter(o => o.status === 'shipped').length || 0,
      delivered: orders?.filter(o => o.status === 'delivered').length || 0,
      cancelled: orders?.filter(o => o.status === 'cancelled').length || 0,
      revenue: orders?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0
    };

    return stats;
  }

  return data;
};

module.exports = {
  createOrder,
  getOrder,
  updateOrderStatus,
  listOrders,
  getOrderStats
};
