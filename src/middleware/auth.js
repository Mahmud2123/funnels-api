"use strict";

const jwt = require('jsonwebtoken');
const { supabase } = require('../config/database');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}

/**
 * Verify JWT and attach user to request
 * Supports both custom JWT and Supabase Auth tokens
 */
const requireAuth = asyncHandler(async (req, res, next) => {
  // 1. Get token from header
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Access denied. No token provided.', 401));
  }

  try {
    // 2. Verify custom JWT first
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (jwtError) {
      // If custom JWT fails, try Supabase Auth
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) {
        throw new AppError('Invalid or expired token', 401);
      }
      decoded = { 
        id: user.id, 
        email: user.email, 
        role: user.app_metadata?.role || 'authenticated',
        type: 'supabase'
      };
    }

    // 3. Check if user exists in admins table for role verification
    if (decoded.role !== 'authenticated') {
      const { data: admin, error: adminError } = await supabase
        .from('admins')
        .select('role, is_active')
        .eq('id', decoded.id)
        .single();

      if (adminError || !admin?.is_active) {
        return next(new AppError('Admin access revoked or not found', 403));
      }
      
      decoded.role = admin.role;
    }

    // 4. Attach user to request
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError('Authentication failed', 401));
  }
});

/**
 * Require specific role(s)
 * @param  {...string} roles 
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${roles.join(' or ')}`, 
          403
        )
      );
    }

    next();
  };
};

/**
 * Optional auth - attaches user if token valid, but doesn't require it
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    }
    next();
  } catch {
    // Continue without user
    next();
  }
});

module.exports = { requireAuth, requireRole, optionalAuth };

