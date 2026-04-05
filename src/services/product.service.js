
"use strict";

const { supabase } = require('../config/database');
const AppError = require('../utils/AppError');

/**
 * Get product with variants
 * @param {string} productId 
 * @param {string} slug 
 */
const getProduct = async (productId, slug = null) => {
  let query = supabase
    .from('products')
    .select(`
      *,
      product_variants (*)
    `)
    .eq('is_active', true);

  if (productId) {
    query = query.eq('id', productId);
  } else if (slug) {
    query = query.eq('slug', slug);
  } else {
    throw new AppError('Product ID or slug required', 400);
  }

  const { data, error } = await query.single();

  if (error || !data) {
    throw new AppError('Product not found', 404);
  }

  return data;
};

/**
 * Calculate final price with variant
 * @param {Object} product 
 * @param {string} variantLabel 
 */
const calculatePrice = (product, variantLabel = null) => {
  let basePrice = product.base_price;
  let variant = null;

  if (variantLabel && product.product_variants) {
    variant = product.product_variants.find(
      v => v.label === variantLabel && v.is_active
    );
    if (variant) {
      basePrice += variant.price_modifier;
    }
  }

  return {
    basePrice: product.base_price,
    finalPrice: basePrice,
    variant: variant || null
  };
};

/**
 * List all active products
 */
const listProducts = async (page = 1, limit = 20) => {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await supabase
    .from('products')
    .select('*', { count: 'exact' })
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    throw new AppError('Failed to fetch products', 500);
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

module.exports = {
  getProduct,
  calculatePrice,
  listProducts
};
