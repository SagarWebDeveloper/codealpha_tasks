export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    data: null,
  });
};

export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier provided';
  }

  if (err.code === 11000) {
    status = 409;
    const fields = Object.keys(err.keyValue || { field: 'value' }).join(', ');
    message = `Duplicate value for: ${fields}`;
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'File is too large. Maximum size is 5MB';
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    status = 400;
    message = 'Unexpected file field';
  }

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({ success: false, message, data: null });
};

export default errorHandler;
