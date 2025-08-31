const express = require('express');
const userService = require('../services/userService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * Create User Endpoint
 * POST /api/create_user
 */
router.post('/create_user', async (req, res) => {
  try {
    logger.info('Create user request received', { body: req.body });

    // Check for required fields
    const { full_name, mob_num, pan_num, manager_id } = req.body;

    if (!full_name || !mob_num || !pan_num || !manager_id) {
      logger.warn('Create user failed - missing required fields', { body: req.body });
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: full_name, mob_num, pan_num, manager_id'
      });
    }

    const result = await userService.createUser(req.body);

    if (!result.success) {
      logger.warn('Create user failed', { error: result.error });
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    logger.info('Create user successful', { user_id: result.data.user_id });
    res.status(201).json({
      success: true,
      message: result.message,
      data: result.data
    });

  } catch (error) {
    logger.error('Create user endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * Get Users Endpoint
 * POST /api/get_users
 */
router.post('/get_users', async (req, res) => {
  try {
    logger.info('Get users request received', { body: req.body });

    // Extract optional filters
    const { user_id, mob_num, manager_id } = req.body;
    const filters = {};

    if (user_id) filters.user_id = user_id;
    if (mob_num) filters.mob_num = mob_num;
    if (manager_id) filters.manager_id = manager_id;

    const result = await userService.getUsers(filters);

    if (!result.success) {
      logger.warn('Get users failed', { error: result.error });
      return res.status(500).json({
        success: false,
        error: result.error,
        users: []
      });
    }

    logger.info('Get users successful', { count: result.users.length });
    res.status(200).json({
      success: true,
      users: result.users
    });

  } catch (error) {
    logger.error('Get users endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      users: []
    });
  }
});

/**
 * Delete User Endpoint
 * POST /api/delete_user
 */
router.post('/delete_user', async (req, res) => {
  try {
    logger.info('Delete user request received', { body: req.body });

    // Check for required fields
    const { user_id, mob_num } = req.body;

    if (!user_id && !mob_num) {
      logger.warn('Delete user failed - missing required fields', { body: req.body });
      return res.status(400).json({
        success: false,
        error: 'Either user_id or mob_num is required'
      });
    }

    const result = await userService.deleteUser(req.body);

    if (!result.success) {
      logger.warn('Delete user failed', { error: result.error });
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    logger.info('Delete user successful', { user_id, mob_num });
    res.status(200).json({
      success: true,
      message: result.message
    });

  } catch (error) {
    logger.error('Delete user endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * Update User Endpoint
 * POST /api/update_user
 */
router.post('/update_user', async (req, res) => {
  try {
    logger.info('Update user request received', { body: req.body });

    // Check for required fields
    const { user_ids, update_data } = req.body;

    if (!user_ids || !Array.isArray(user_ids) || user_ids.length === 0) {
      logger.warn('Update user failed - missing or invalid user_ids', { body: req.body });
      return res.status(400).json({
        success: false,
        error: 'user_ids is required and must be a non-empty array'
      });
    }

    if (!update_data || typeof update_data !== 'object') {
      logger.warn('Update user failed - missing or invalid update_data', { body: req.body });
      return res.status(400).json({
        success: false,
        error: 'update_data is required and must be an object'
      });
    }

    // Check if update_data has at least one field
    if (Object.keys(update_data).length === 0) {
      logger.warn('Update user failed - update_data is empty', { body: req.body });
      return res.status(400).json({
        success: false,
        error: 'update_data must contain at least one field to update'
      });
    }

    const result = await userService.updateUsers(user_ids, update_data);

    if (!result.success) {
      logger.warn('Update user failed', { error: result.error });
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    logger.info('Update user successful', { 
      updated_users: result.data.updated_users,
      update_data: result.data.update_data 
    });
    res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });

  } catch (error) {
    logger.error('Update user endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;
