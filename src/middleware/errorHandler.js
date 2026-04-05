
"use strict";

const AppError = require('../utils/AppError');

/**
 * Global error handling middleware
 * Converts all errors to standardized JSON responses
 */
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Handle specific error types
  let error = { ...err };
  error.message = err.message;

  // Zod validation errors
  if (err.name === 'ZodError') {
    error = handleZodError(err);
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid token. Please log in again.', 401);
  }
  
  if (err.name === 'TokenExpiredError') {
    error = new AppError('Your token has expired. Please log in again.', 401);
  }

  // Supabase errors
  if (err.code?.startsWith('PGRST') || err.code?.startsWith('22')) {
    error = handleSupabaseError(err);
  }

  // PostgreSQL unique constraint violation
  if (err.code === '23505') {
    const field = err.details?.split('=')[0]?.split('(')[1]?.replace(')', '') || 'field';
    error = new AppError(`${field} already exists. Please use a different value.`, 409);
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    error = new AppError('Referenced record not found.', 400);
  }

  // Send response
  const response = {
    status: error.status,
    statusCode: error.statusCode,
    message: error.message,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method,
    requestId: req.id || undefined
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.originalError = err;
  }

  // Include validation errors if present
  if (error.errors) {
    response.errors = error.errors;
  }

  res.status(error.statusCode).json(response);
};

/**
 * Format Zod validation errors
 */
const handleZodError = (err) => {
  const errors = err.errors?.map(e => ({
    field: e.path.join('.'),
    message: e.message,
    code: e.code
  })) || [];

  const message = errors.length > 0 
    ? `Validation failed: ${errors.map(e => `${e.field} (${e.message})`).join(', ')}`
    : 'Invalid input data';

  const appError = new AppError(message, 400);
  appError.errors = errors;
  return appError;
};

/**
 * Format Supabase/PostgREST errors
 */
const handleSupabaseError = (err) => {
  let message = 'Database operation failed';
  let statusCode = 500;

  // PostgREST error codes
  const errorMap = {
    'PGRST116': { message: 'Results contain more than one row', status: 406 },
    'PGRST301': { message: 'JWT expired', status: 401 },
    'PGRST302': { message: 'JWT invalid', status: 401 }
  };

  if (err.code && errorMap[err.code]) {
    message = errorMap[err.code].message;
    statusCode = errorMap[err.code].status;
  }

  return new AppError(message, statusCode);
};

module.exports = { errorHandler };

