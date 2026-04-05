
"use strict";

/**
 * Wrapper for async route handlers to catch errors
 * @param {Function} fn 
 * @returns {Function}
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;
