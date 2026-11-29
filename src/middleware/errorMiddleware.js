export function notFound(req, res, next) {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  if (err.code === 11000) {
    return res.status(409).json({
      status: 'fail',
      message: 'Email already exists',
    });
  }

  const statusCode = err.statusCode || 500;

  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    status: 'fail',
    message: err.message || 'Internal server error',
  });
}
