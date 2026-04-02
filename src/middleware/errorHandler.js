const { AppError } = require("../utils/errors");

/**
 * Global error handling middleware.
 * Catches all errors thrown or passed via next(err) and returns
 * a consistent JSON error response.
 */
function errorHandler(err, req, res, _next) {
  // Log for debugging in development
  if (process.env.NODE_ENV === "development") {
    console.error(`[ERROR] ${err.code || "UNKNOWN"}: ${err.message}`);
    if (!err.isOperational) {
      console.error(err.stack);
    }
  }

  // Known operational errors
  if (err instanceof AppError) {
    const response = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    };

    // Include validation details if present
    if (err.details && err.details.length > 0) {
      response.error.details = err.details;
    }

    return res.status(err.statusCode).json(response);
  }

  // JSON parse errors from body-parser
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON",
      },
    });
  }

  // Unexpected / programming errors — don't leak internals
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  });
}

module.exports = { errorHandler };
