class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

const notFound = (req, res, next) => {
  next(new ApiError(404, `Không tìm thấy endpoint: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Đã có lỗi xảy ra trên máy chủ';
  let details = err.details || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Dữ liệu không hợp lệ';
    details = Object.values(err.errors).map((e) => e.message);
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = 'Dữ liệu đã tồn tại (trùng lặp)';
    details = Object.keys(err.keyValue || {});
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Giá trị không hợp lệ: ${err.value}`;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error('❌ Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
  });
};

module.exports = { ApiError, notFound, errorHandler };
