const ApiError = require('../utils/ApiError');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    statusCode = 409;
  }
  if (err.name === 'ValidationError') {
    message = Object.values(err.errors).map((e) => e.message).join(', ');
    statusCode = 400;
  }
  if (err.name === 'JsonWebTokenError') { message = 'Invalid token. Please log in again.'; statusCode = 401; }
  if (err.name === 'TokenExpiredError') { message = 'Session expired. Please log in again.'; statusCode = 401; }
  if (err.name === 'CastError') { message = 'Invalid ID format.'; statusCode = 400; }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { ApiError, errorHandler };
