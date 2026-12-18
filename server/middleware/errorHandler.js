// A small error class so controllers can say "this is a 404" or "this is a 400".
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// For URLs that match no route.
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Every error in the app ends up here (Express knows it is an error handler
// because it takes 4 arguments). It turns the error into clean JSON.
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let details;

  if (err.name === 'ValidationError') {
    // Mongoose schema rules failed: collect every field message.
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => e.message);
  } else if (err.name === 'CastError') {
    // e.g. /api/orders/abc where "abc" is not a valid MongoDB id.
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    // Duplicate value on a unique field (phone).
    status = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `A record with this ${field} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  }

  if (status === 500) console.error(err);

  res.status(status).json({ error: message, ...(details && { details }) });
}

module.exports = { ApiError, notFound, errorHandler };
