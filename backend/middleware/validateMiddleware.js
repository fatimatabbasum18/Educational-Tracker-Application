const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Validate express-validator rules and return structured field errors if any fail.
 */
const validateRequest = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formatted = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, formatted[0].message, formatted));
  }
  return next();
};

module.exports = validateRequest;
