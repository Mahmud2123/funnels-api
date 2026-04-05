
"use strict";

//const { supabase } = require('../config/database');
const AppError = require('../utils/AppError');
// Ensure you import supabaseAdmin from your database config
const { supabase, supabaseAdmin } = require('../config/database');





const createProduct = async (productData) => {
  // Use supabaseAdmin instead of supabase
  const { data, error } = await supabaseAdmin
    .from('products')
    .insert(productData)
    .select();

  if (error) {
    console.error('Create Product Error:', error);
    throw new AppError(error.message, 500);
  }

  return Array.isArray(productData) ? data : data[0];
};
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
const listProducts = async (options = {}) => {
  const { page = 1, limit = 20, includeInactive = false } = options;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from('products')
    .select('*', { count: 'exact' })
    .range(from, to)
    .order('created_at', { ascending: false });

  // If not admin, only show active products
  if (!includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error, count } = await query;
  if (error) throw new AppError('Failed to fetch products', 500);

  return data; // Return the array directly as your controller expects products.length
};

module.exports = {
  createProduct,
  getProduct,
  calculatePrice,
  listProducts
};
