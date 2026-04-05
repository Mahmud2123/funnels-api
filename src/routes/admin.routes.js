
"use strict";

const express = require('express');
const router = express.Router();

const adminController = require('../controllers/admin.controller');
const { requireAuth, requireRole } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// All routes require super_admin or manager role
router.use(requireAuth);
router.use(requireRole('super_admin', 'manager'));

router.get('/dashboard', apiLimiter, adminController.getDashboardStats);
router.get('/admins', requireRole('super_admin'), adminController.listAdmins);
router.patch('/admins/:id/deactivate', requireRole('super_admin'), adminController.deactivateAdmin);
router.patch('/admins/:id/activate', requireRole('super_admin'), adminController.activateAdmin);

module.exports = router;
