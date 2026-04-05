"use strict";

const productService = require("../services/product.service");
const { AppError } = require("../middleware/errorHandler");

/**
 * List all products
 * GET /api/products?admin=true
 */
exports.listProducts = async (req, res, next) => {
  try {
    // If 'admin=true' is passed and the user is an admin, show all products
    const includeInactive = req.query.admin === "true" && req.admin;
    
    const products = await productService.listProducts({ includeInactive });

    res.status(200).json({
      status: "success",
      results: products.length,
      data: { products },
    });
  } catch (error) {
    next(error);
  }
};





/**
 * Get a single product by slug
 * GET /api/products/:slug
 */
exports.getProduct = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const product = await productService.getProductBySlug(slug);

    res.status(200).json({
      status: "success",
      data: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Create a new product
 * POST /api/products
 */
exports.createProduct = async (req, res, next) => {
  try {
    // Payload validation is handled by your 'validate' middleware in the route
    const product = await productService.createProduct(req.body);

    res.status(201).json({
      status: "success",
      message: "Product created successfully",
      data: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Update product details
 * PATCH /api/products/:id
 */
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await productService.updateProduct(id, req.body);

    res.status(200).json({
      status: "success",
      message: "Product updated successfully",
      data: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Add a variant to a product
 * POST /api/products/:id/variants
 */
exports.addVariant = async (req, res, next) => {
  try {
    const { id } = req.params;
    const variant = await productService.addVariant(id, req.body);

    res.status(201).json({
      status: "success",
      message: "Variant added successfully",
      data: { variant },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public/Internal: Resolve price for checkout
 * POST /api/products/price-check
 */
exports.getPriceCheck = async (req, res, next) => {
  try {
    const { productId, variantLabel } = req.body;

    if (!productId) {
      throw new AppError("Product ID is required for price verification.", 400);
    }

    const price = await productService.resolveUnitPrice(productId, variantLabel);

    res.status(200).json({
      status: "success",
      data: { 
        unitPrice: price,
        formattedPrice: `₦${price.toLocaleString("en-NG")}`
      },
    });
  } catch (error) {
    next(error);
  }
};