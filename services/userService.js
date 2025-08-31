const { runQuery, runQuerySingle, runExecute } = require('../database/database');
const { validateUserCreation, validateUserUpdate, validateUserIds } = require('../utils/validation');
const logger = require('../utils/logger');

/**
 * Create a new user
 * @param {Object} userData - User data to create
 * @returns {Promise<Object>} - Result of user creation
 */
async function createUser(userData) {
  try {
    logger.info('Creating new user', { userData });

    // Validate user data
    const validation = await validateUserCreation(userData);
    if (!validation.isValid) {
      logger.warn('User creation validation failed', { error: validation.error });
      return {
        success: false,
        error: validation.error
      };
    }

    const { data: normalizedData } = validation;

    // Check if mobile number already exists
    const existingUserByMobile = await runQuerySingle(
      'SELECT user_id FROM users WHERE mob_num = ? AND is_active = 1',
      [normalizedData.mob_num]
    );

    if (existingUserByMobile) {
      logger.warn('User creation failed - mobile number already exists', { mob_num: normalizedData.mob_num });
      return {
        success: false,
        error: 'Mobile number already exists'
      };
    }

    // Check if PAN number already exists
    const existingUserByPAN = await runQuerySingle(
      'SELECT user_id FROM users WHERE pan_num = ? AND is_active = 1',
      [normalizedData.pan_num]
    );

    if (existingUserByPAN) {
      logger.warn('User creation failed - PAN number already exists', { pan_num: normalizedData.pan_num });
      return {
        success: false,
        error: 'PAN number already exists'
      };
    }

    // Insert new user
    const result = await runExecute(
      `INSERT INTO users (user_id, full_name, mob_num, pan_num, manager_id, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [normalizedData.user_id, normalizedData.full_name, normalizedData.mob_num, normalizedData.pan_num, normalizedData.manager_id]
    );

    if (result.changes === 0) {
      logger.error('User creation failed - no rows affected');
      return {
        success: false,
        error: 'Failed to create user'
      };
    }

    logger.info('User created successfully', { user_id: normalizedData.user_id });
    return {
      success: true,
      message: 'User created successfully',
      data: {
        user_id: normalizedData.user_id,
        full_name: normalizedData.full_name,
        mob_num: normalizedData.mob_num,
        pan_num: normalizedData.pan_num,
        manager_id: normalizedData.manager_id
      }
    };

  } catch (error) {
    logger.error('Error creating user:', error);
    return {
      success: false,
      error: 'Internal server error'
    };
  }
}

/**
 * Get users based on filters
 * @param {Object} filters - Optional filters (user_id, mob_num, manager_id)
 * @returns {Promise<Object>} - Result with users array
 */
async function getUsers(filters = {}) {
  try {
    logger.info('Getting users', { filters });

    let query = `
      SELECT u.user_id, u.full_name, u.mob_num, u.pan_num, u.manager_id, 
             u.is_active, u.created_at, u.updated_at,
             m.is_active as manager_is_active
      FROM users u
      LEFT JOIN managers m ON u.manager_id = m.manager_id
      WHERE u.is_active = 1
    `;
    const params = [];

    // Apply filters
    if (filters.user_id) {
      query += ' AND u.user_id = ?';
      params.push(filters.user_id);
    }

    if (filters.mob_num) {
      // Normalize mobile number for search
      let cleanNumber = filters.mob_num.replace(/\D/g, '');
      if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
        cleanNumber = cleanNumber.substring(2);
      } else if (cleanNumber.startsWith('0') && cleanNumber.length === 11) {
        cleanNumber = cleanNumber.substring(1);
      }
      
      query += ' AND u.mob_num = ?';
      params.push(cleanNumber);
    }

    if (filters.manager_id) {
      query += ' AND u.manager_id = ?';
      params.push(filters.manager_id);
    }

    query += ' ORDER BY u.created_at DESC';

    const users = await runQuery(query, params);

    logger.info('Users retrieved successfully', { count: users.length });
    return {
      success: true,
      users: users
    };

  } catch (error) {
    logger.error('Error getting users:', error);
    return {
      success: false,
      error: 'Internal server error',
      users: []
    };
  }
}

/**
 * Delete a user by user_id or mobile number
 * @param {Object} deleteData - Contains user_id or mob_num
 * @returns {Promise<Object>} - Result of user deletion
 */
async function deleteUser(deleteData) {
  try {
    logger.info('Deleting user', { deleteData });

    if (!deleteData.user_id && !deleteData.mob_num) {
      logger.warn('Delete user failed - no user_id or mob_num provided');
      return {
        success: false,
        error: 'Either user_id or mob_num is required'
      };
    }

    let query = 'UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE is_active = 1';
    const params = [];

    if (deleteData.user_id) {
      query += ' AND user_id = ?';
      params.push(deleteData.user_id);
    } else if (deleteData.mob_num) {
      // Normalize mobile number
      let cleanNumber = deleteData.mob_num.replace(/\D/g, '');
      if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
        cleanNumber = cleanNumber.substring(2);
      } else if (cleanNumber.startsWith('0') && cleanNumber.length === 11) {
        cleanNumber = cleanNumber.substring(1);
      }
      
      query += ' AND mob_num = ?';
      params.push(cleanNumber);
    }

    const result = await runExecute(query, params);

    if (result.changes === 0) {
      logger.warn('Delete user failed - user not found', { deleteData });
      return {
        success: false,
        error: 'User not found'
      };
    }

    logger.info('User deleted successfully', { deleteData, changes: result.changes });
    return {
      success: true,
      message: 'User deleted successfully'
    };

  } catch (error) {
    logger.error('Error deleting user:', error);
    return {
      success: false,
      error: 'Internal server error'
    };
  }
}

/**
 * Update users
 * @param {Array} userIds - Array of user IDs to update
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} - Result of user update
 */
async function updateUsers(userIds, updateData) {
  try {
    logger.info('Updating users', { userIds, updateData });

    // Validate user IDs
    const userIdsValidation = validateUserIds(userIds);
    if (!userIdsValidation.isValid) {
      logger.warn('Update users failed - invalid user IDs', { error: userIdsValidation.error });
      return {
        success: false,
        error: userIdsValidation.error
      };
    }

    // Validate update data
    const updateValidation = await validateUserUpdate(updateData);
    if (!updateValidation.isValid) {
      logger.warn('Update users failed - invalid update data', { error: updateValidation.error });
      return {
        success: false,
        error: updateValidation.error
      };
    }

    const { data: normalizedUpdateData } = updateValidation;
    const validUserIds = userIdsValidation.data;

    // Check if users exist
    const existingUsers = await runQuery(
      'SELECT user_id FROM users WHERE user_id IN (' + validUserIds.map(() => '?').join(',') + ') AND is_active = 1',
      validUserIds
    );

    if (existingUsers.length !== validUserIds.length) {
      logger.warn('Update users failed - some users not found', { 
        requested: validUserIds.length, 
        found: existingUsers.length 
      });
      return {
        success: false,
        error: 'Some users not found'
      };
    }

    // Check for duplicate mobile numbers if updating mobile number
    if (normalizedUpdateData.mob_num) {
      const duplicateMobile = await runQuery(
        'SELECT user_id FROM users WHERE mob_num = ? AND user_id NOT IN (' + validUserIds.map(() => '?').join(',') + ') AND is_active = 1',
        [normalizedUpdateData.mob_num, ...validUserIds]
      );

      if (duplicateMobile.length > 0) {
        logger.warn('Update users failed - mobile number already exists', { mob_num: normalizedUpdateData.mob_num });
        return {
          success: false,
          error: 'Mobile number already exists for another user'
        };
      }
    }

    // Check for duplicate PAN numbers if updating PAN number
    if (normalizedUpdateData.pan_num) {
      const duplicatePAN = await runQuery(
        'SELECT user_id FROM users WHERE pan_num = ? AND user_id NOT IN (' + validUserIds.map(() => '?').join(',') + ') AND is_active = 1',
        [normalizedUpdateData.pan_num, ...validUserIds]
      );

      if (duplicatePAN.length > 0) {
        logger.warn('Update users failed - PAN number already exists', { pan_num: normalizedUpdateData.pan_num });
        return {
          success: false,
          error: 'PAN number already exists for another user'
        };
      }
    }

    // Handle manager update specially
    if (normalizedUpdateData.manager_id) {
      // For manager updates, we need to handle the case where users already have managers
      const usersWithManagers = await runQuery(
        'SELECT user_id, manager_id FROM users WHERE user_id IN (' + validUserIds.map(() => '?').join(',') + ') AND manager_id IS NOT NULL AND is_active = 1',
        validUserIds
      );

      // Deactivate current manager relationships
      if (usersWithManagers.length > 0) {
        const currentManagerIds = usersWithManagers.map(u => u.user_id);
        await runExecute(
          'UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id IN (' + currentManagerIds.map(() => '?').join(',') + ')',
          currentManagerIds
        );

        // Create new entries with updated manager
        for (const user of usersWithManagers) {
          const userData = await runQuerySingle(
            'SELECT full_name, mob_num, pan_num FROM users WHERE user_id = ?',
            [user.user_id]
          );

          await runExecute(
            `INSERT INTO users (user_id, full_name, mob_num, pan_num, manager_id, is_active, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [user.user_id, userData.full_name, userData.mob_num, userData.pan_num, normalizedUpdateData.manager_id]
          );
        }
      }

      // Update users without current managers
      const usersWithoutManagers = validUserIds.filter(id => 
        !usersWithManagers.find(u => u.user_id === id)
      );

      if (usersWithoutManagers.length > 0) {
        const updateFields = Object.keys(normalizedUpdateData)
          .filter(key => key !== 'manager_id')
          .map(key => `${key} = ?`)
          .join(', ');

        if (updateFields.length > 0) {
          const updateParams = Object.keys(normalizedUpdateData)
            .filter(key => key !== 'manager_id')
            .map(key => normalizedUpdateData[key]);

          await runExecute(
            `UPDATE users SET ${updateFields}, manager_id = ?, updated_at = CURRENT_TIMESTAMP 
             WHERE user_id IN (` + usersWithoutManagers.map(() => '?').join(',') + `) AND is_active = 1`,
            [...updateParams, normalizedUpdateData.manager_id, ...usersWithoutManagers]
          );
        } else {
          await runExecute(
            `UPDATE users SET manager_id = ?, updated_at = CURRENT_TIMESTAMP 
             WHERE user_id IN (` + usersWithoutManagers.map(() => '?').join(',') + `) AND is_active = 1`,
            [normalizedUpdateData.manager_id, ...usersWithoutManagers]
          );
        }
      }
    } else {
      // Regular update without manager change
      const updateFields = Object.keys(normalizedUpdateData)
        .map(key => `${key} = ?`)
        .join(', ');

      const updateParams = Object.keys(normalizedUpdateData)
        .map(key => normalizedUpdateData[key]);

      await runExecute(
        `UPDATE users SET ${updateFields}, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id IN (` + validUserIds.map(() => '?').join(',') + `) AND is_active = 1`,
        [...updateParams, ...validUserIds]
      );
    }

    logger.info('Users updated successfully', { userIds: validUserIds, updateData: normalizedUpdateData });
    return {
      success: true,
      message: 'Users updated successfully',
      data: {
        updated_users: validUserIds.length,
        update_data: normalizedUpdateData
      }
    };

  } catch (error) {
    logger.error('Error updating users:', error);
    return {
      success: false,
      error: 'Internal server error'
    };
  }
}

module.exports = {
  createUser,
  getUsers,
  deleteUser,
  updateUsers
};
