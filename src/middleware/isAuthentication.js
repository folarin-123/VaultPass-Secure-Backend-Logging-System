const jwt = require('jsonwebtoken');
const { User, Log } = require('../models/user.models');

const createLog = async (action, userId, ipAddress, details = {}) => {
  try {
    await Log.create({ action, userId, email: details.email, ipAddress, details });
  } catch (error) {
    console.error('Log creation failed:', error.message);
  }
};

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization token required.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please login again.' });
    }
    return res.status(401).json({ message: 'Invalid token.' });
  }
};

const authorize = (...allowedRoles) => {
  return async (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      await createLog('forbidden_access', req.user ? req.user._id : null, req.ip, {
        route: req.originalUrl,
        role: req.user ? req.user.role : 'unknown',
      });
      return res.status(403).json({ message: 'Forbidden. You do not have access to this resource.' });
    }
    next();
  };
};

const notFound = (req, res) => {
  res.status(404).json({ message: 'Route not found.' });
};

const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message || 'Server error.',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
};

module.exports = {
  createLog,
  protect,
  authorize,
  notFound,
  errorHandler,
};
