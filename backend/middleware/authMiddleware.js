const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Authenticate requests via Bearer JWT and attach the active user to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Not authorized. Please sign in to access this resource.');
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new ApiError(401, 'Authentication token is missing.');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new ApiError(500, 'Server authentication configuration error.');
  }

  const decoded = jwt.verify(token, secret);
  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new ApiError(401, 'The account associated with this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator.');
  }

  req.user = user;
  next();
});

/**
 * Restrict route access to users matching one of the permitted roles.
 */
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new ApiError(
        403,
        `Access denied. Role '${req.user?.role || 'Guest'}' is not authorized for this action.`
      )
    );
  }
  return next();
};

module.exports = { protect, authorize };
