const { v4: uuidv4 } = require('uuid');
const { runQuerySingle } = require('../database/database');
const logger = require('./logger');

/**
 * Validates if a string is not empty
 * @param {string} value - The value to validate
 * @param {string} fieldName - The name of the field for error messages
 * @returns {Object} - Validation result
 */
function validateRequired(value, fieldName) {
  if (!value || typeof value !== 'string' || value.trim().length === 0) {
    return {
      isValid: false,
      error: `${fieldName} is required and cannot be empty`
    };
  }
  return { isValid: true };
}

/**
 * Validates and normalizes mobile number
 * @param {string} mobNum - The mobile number to validate
 * @returns {Object} - Validation result with normalized number
 */
function validateMobileNumber(mobNum) {
  if (!mobNum || typeof mobNum !== 'string') {
    return {
      isValid: false,
      error: 'Mobile number is required and must be a string'
    };
  }

  // Remove all non-digit characters
  let cleanNumber = mobNum.replace(/\D/g, '');
  
  // Handle common prefixes
  if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
    cleanNumber = cleanNumber.substring(2);
  } else if (cleanNumber.startsWith('0') && cleanNumber.length === 11) {
    cleanNumber = cleanNumber.substring(1);
  }

  // Validate 10-digit format
  if (cleanNumber.length !== 10) {
    return {
      isValid: false,
      error: 'Mobile number must be a valid 10-digit number'
    };
  }

  // Check if it starts with valid digits (6-9)
  if (!/^[6-9]/.test(cleanNumber)) {
    return {
      isValid: false,
      error: 'Mobile number must start with 6, 7, 8, or 9'
    };
  }

  return {
    isValid: true,
    normalizedNumber: cleanNumber
  };
}

/**
 * Validates and normalizes PAN number
 * @param {string} panNum - The PAN number to validate
 * @returns {Object} - Validation result with normalized PAN
 */
function validatePANNumber(panNum) {
  if (!panNum || typeof panNum !== 'string') {
    return {
      isValid: false,
      error: 'PAN number is required and must be a string'
    };
  }

  // Convert to uppercase and remove spaces
  let cleanPAN = panNum.toUpperCase().replace(/\s/g, '');
  
  // PAN format: ABCDE1234F (5 letters + 4 digits + 1 letter)
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  
  if (!panRegex.test(cleanPAN)) {
    return {
      isValid: false,
      error: 'PAN number must be in format ABCDE1234F (5 letters + 4 digits + 1 letter)'
    };
  }

  return {
    isValid: true,
    normalizedPAN: cleanPAN
  };
}

/**
 * Validates UUID format
 * @param {string} uuid - The UUID to validate
 * @param {string} fieldName - The name of the field for error messages
 * @returns {Object} - Validation result
 */
function validateUUID(uuid, fieldName) {
  if (!uuid || typeof uuid !== 'string') {
    return {
      isValid: false,
      error: `${fieldName} is required and must be a string`
    };
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  
  if (!uuidRegex.test(uuid)) {
    return {
      isValid: false,
      error: `${fieldName} must be a valid UUID v4 format`
    };
  }

  return { isValid: true };
}

/**
 * Validates if manager exists and is active
 * @param {string} managerId - The manager ID to validate
 * @returns {Promise<Object>} - Validation result
 */
async function validateManager(managerId) {
  if (!managerId) {
    return {
      isValid: false,
      error: 'Manager ID is required'
    };
  }

  const uuidValidation = validateUUID(managerId, 'Manager ID');
  if (!uuidValidation.isValid) {
    return uuidValidation;
  }

  try {
    const manager = await runQuerySingle(
      'SELECT manager_id, is_active FROM managers WHERE manager_id = ?',
      [managerId]
    );

    if (!manager) {
      return {
        isValid: false,
        error: 'Manager not found'
      };
    }

    if (!manager.is_active) {
      return {
        isValid: false,
        error: 'Manager is not active'
      };
    }

    return { isValid: true };
  } catch (error) {
    logger.error('Error validating manager:', error);
    return {
      isValid: false,
      error: 'Error validating manager'
    };
  }
}

/**
 * Validates user creation data
 * @param {Object} userData - The user data to validate
 * @returns {Promise<Object>} - Validation result with normalized data
 */
async function validateUserCreation(userData) {
  const errors = [];
  const normalizedData = {};

  // Check for required fields
  if (!userData) {
    return {
      isValid: false,
      error: 'User data is required'
    };
  }

  // Validate full_name
  const fullNameValidation = validateRequired(userData.full_name, 'Full name');
  if (!fullNameValidation.isValid) {
    errors.push(fullNameValidation.error);
  } else {
    normalizedData.full_name = userData.full_name.trim();
  }

  // Validate mobile number
  const mobileValidation = validateMobileNumber(userData.mob_num);
  if (!mobileValidation.isValid) {
    errors.push(mobileValidation.error);
  } else {
    normalizedData.mob_num = mobileValidation.normalizedNumber;
  }

  // Validate PAN number
  const panValidation = validatePANNumber(userData.pan_num);
  if (!panValidation.isValid) {
    errors.push(panValidation.error);
  } else {
    normalizedData.pan_num = panValidation.normalizedPAN;
  }

  // Validate manager_id
  const managerValidation = await validateManager(userData.manager_id);
  if (!managerValidation.isValid) {
    errors.push(managerValidation.error);
  } else {
    normalizedData.manager_id = userData.manager_id;
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      error: errors.join('; ')
    };
  }

  // Generate user_id
  normalizedData.user_id = uuidv4();

  return {
    isValid: true,
    data: normalizedData
  };
}

/**
 * Validates user update data
 * @param {Object} updateData - The update data to validate
 * @returns {Promise<Object>} - Validation result with normalized data
 */
async function validateUserUpdate(updateData) {
  const errors = [];
  const normalizedData = {};

  if (!updateData || typeof updateData !== 'object') {
    return {
      isValid: false,
      error: 'Update data is required and must be an object'
    };
  }

  // Validate each field if provided
  if (updateData.full_name !== undefined) {
    const fullNameValidation = validateRequired(updateData.full_name, 'Full name');
    if (!fullNameValidation.isValid) {
      errors.push(fullNameValidation.error);
    } else {
      normalizedData.full_name = updateData.full_name.trim();
    }
  }

  if (updateData.mob_num !== undefined) {
    const mobileValidation = validateMobileNumber(updateData.mob_num);
    if (!mobileValidation.isValid) {
      errors.push(mobileValidation.error);
    } else {
      normalizedData.mob_num = mobileValidation.normalizedNumber;
    }
  }

  if (updateData.pan_num !== undefined) {
    const panValidation = validatePANNumber(updateData.pan_num);
    if (!panValidation.isValid) {
      errors.push(panValidation.error);
    } else {
      normalizedData.pan_num = panValidation.normalizedPAN;
    }
  }

  if (updateData.manager_id !== undefined) {
    const managerValidation = await validateManager(updateData.manager_id);
    if (!managerValidation.isValid) {
      errors.push(managerValidation.error);
    } else {
      normalizedData.manager_id = updateData.manager_id;
    }
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      error: errors.join('; ')
    };
  }

  return {
    isValid: true,
    data: normalizedData
  };
}

/**
 * Validates user IDs array
 * @param {Array} userIds - Array of user IDs to validate
 * @returns {Object} - Validation result
 */
function validateUserIds(userIds) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return {
      isValid: false,
      error: 'User IDs must be a non-empty array'
    };
  }

  const errors = [];
  const validUserIds = [];

  for (const userId of userIds) {
    const uuidValidation = validateUUID(userId, 'User ID');
    if (!uuidValidation.isValid) {
      errors.push(uuidValidation.error);
    } else {
      validUserIds.push(userId);
    }
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      error: errors.join('; ')
    };
  }

  return {
    isValid: true,
    data: validUserIds
  };
}

module.exports = {
  validateRequired,
  validateMobileNumber,
  validatePANNumber,
  validateUUID,
  validateManager,
  validateUserCreation,
  validateUserUpdate,
  validateUserIds
};
