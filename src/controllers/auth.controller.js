"use strict";

const jwt = require('jsonwebtoken');
const { supabase, supabaseAdmin } = require('../config/database');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * Admin login
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validatedBody;

  // 1. Authenticate with Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (authError || !authData.user) {
    throw new AppError('Invalid email or password', 401);
  }

  // 2. Check if user exists in admins table
  const { data: admin, error: adminError } = await supabase
    .from('admins')
    .select('role, is_active')
    .eq('id', authData.user.id)
    .single();

  if (adminError || !admin) {
    throw new AppError('Access denied. Not an admin account.', 403);
  }

  if (!admin.is_active) {
    throw new AppError('Account has been deactivated', 403);
  }

  // 3. Generate custom JWT
  const token = jwt.sign(
    {
      id: authData.user.id,
      email: authData.user.email,
      role: admin.role,
      type: 'admin'
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  // 4. Return response
  res.status(200).json({
    status: 'success',
    message: 'Login successful',
    data: {
      user: {
        id: authData.user.id,
        email: authData.user.email,
        role: admin.role
      },
      token,
      expiresIn: JWT_EXPIRES_IN
    }
  });
});

/**
 * Create admin account (super admin only)
 * POST /api/v1/auth/create-admin
 */
const createAdmin = asyncHandler(async (req, res) => {
  const { email, password, role } = req.validatedBody;

  if (!supabaseAdmin) {
    throw new AppError('Service role key required', 500);
  }

  // 1. Create user in Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role }
  });

  if (authError) {
    if (authError.message.includes('already exists')) {
      throw new AppError('Email already registered', 409);
    }
    throw new AppError('Failed to create admin account', 500);
  }

  // 2. Insert into admins table
  const { data: admin, error: adminError } = await supabaseAdmin
    .from('admins')
    .insert([{
      id: authData.user.id,
      email,
      role,
      is_active: true
    }])
    .select()
    .single();

  if (adminError) {
    // Rollback: delete auth user
    await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
    throw new AppError('Failed to create admin record', 500);
  }

  res.status(201).json({
    status: 'success',
    message: 'Admin account created successfully',
    data: { admin }
  });
});

/**
 * Get current user profile
 * GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      user: req.user
    }
  });
});

/**
 * Logout (client-side token removal, but we can revoke refresh tokens)
 * POST /api/v1/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const { error } = await supabase.auth.signOut();
  
  if (error) {
    console.error('Logout error:', error);
  }

  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully'
  });
});

module.exports = {
  login,
  createAdmin,
  getMe,
  logout
};
