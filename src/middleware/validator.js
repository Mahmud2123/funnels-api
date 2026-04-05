
"use strict";

const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

/**
 * Middleware factory for Zod schema validation
 * @param {Object} schemas - Object containing body, query, params schemas
 * @returns {Function} Express middleware
 */
const validate = (schemas) => {
  return async (req, res, next) => {
    try {
      const validationPromises = [];

      if (schemas.body) {
        validationPromises.push(
          schemas.body.parseAsync(req.body).then(data => {
            req.validatedBody = data;
          })
        );
      }

      if (schemas.query) {
        validationPromises.push(
          schemas.query.parseAsync(req.query).then(data => {
            req.validatedQuery = data;
          })
        );
      }

      if (schemas.params) {
        validationPromises.push(
          schemas.params.parseAsync(req.params).then(data => {
            req.validatedParams = data;
          })
        );
      }

      await Promise.all(validationPromises);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
          received: err.received
        }));

        const appError = new AppError(
          `Validation failed: ${formattedErrors.map(e => `${e.field} - ${e.message}`).join(', ')}`,
          400
        );
        appError.errors = formattedErrors;
        appError.name = 'ZodError';
        return next(appError);
      }
      next(error);
    }
  };
};

/**
 * Sanitize request data to prevent NoSQL injection
 */
const sanitize = (req, res, next) => {
  // Remove fields that start with $ (MongoDB operators) or contain .
  const sanitizeObj = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    
    Object.keys(obj).forEach(key => {
      if (key.startsWith('$') || key.includes('.')) {
        delete obj[key];
      } else if (typeof obj[key] === 'object') {
        sanitizeObj(obj[key]);
      }
    });
    return obj;
  };

  if (req.body) req.body = sanitizeObj(req.body);
  if (req.query) req.query = sanitizeObj(req.query);
  if (req.params) req.params = sanitizeObj(req.params);

  next();
};

module.exports = { validate, sanitize };
