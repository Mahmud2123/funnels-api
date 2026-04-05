
"use strict";

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');
const { createClient } = require('redis');

// Create Redis client if REDIS_URL is provided
let redisClient;
if (process.env.REDIS_URL) {
  redisClient = createClient({ url: process.env.REDIS_URL });
  redisClient.connect().catch(console.error);
}

/**
 * Create rate limiter with optional Redis store
 * @param {Object} options 
 */
const createLimiter = (options) => {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip health checks
      return req.path === '/health';
    },
    keyGenerator: (req) => {
      // Use IP + user ID if authenticated for more accurate limiting
      const userId = req.user?.id || '';
      return `${req.ip}-${userId}`;
    },
    handler: (req, res, next, options) => {
      res.status(options.statusCode).json({
        status: 'fail',
        statusCode: options.statusCode,
        message: options.message,
        retryAfter: Math.ceil(options.windowMs / 1000)
      });
    }
  };

  const limiterOptions = { ...defaultOptions, ...options };

  // Use Redis store if available (for distributed systems)
  if (redisClient && process.env.NODE_ENV === 'production') {
    limiterOptions.store = new RedisStore({
      sendCommand: (...args) => redisClient.sendCommand(args),
      prefix: 'rl:'
    });
  }

  return rateLimit(limiterOptions);
};

// Order submission limiter: 20 orders per 15 minutes per IP
const orderLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many order attempts. Please try again later.',
  statusCode: 429,
  skipSuccessfulRequests: false // Count all attempts to prevent abuse
});

// Auth limiter: 5 attempts per 15 minutes
const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many authentication attempts. Please try again later.',
  skipSuccessfulRequests: true // Don't count successful logins
});

// General API limiter: 100 requests per minute
const apiLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 100,
  message: 'Too many requests. Please slow down.'
});

// Coupon validation limiter: 30 per minute
const couponLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many coupon validation attempts.'
});

module.exports = {
  orderLimiter,
  authLimiter,
  apiLimiter,
  couponLimiter,
  createLimiter
};
