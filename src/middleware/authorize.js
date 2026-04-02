const { ForbiddenError, AuthenticationError } = require("../utils/errors");
const { hasPermission } = require("../config/roles");

/**
 * Middleware factory: Checks if the authenticated user's role
 * has the required permission.
 *
 * Usage: authorize("records:create")
 *
 * @param {string} permission - Permission string from roles config
 * @returns {Function} Express middleware
 */
function authorize(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AuthenticationError("User not authenticated"));
    }

    if (!hasPermission(req.user.role, permission)) {
      return next(
        new ForbiddenError(
          `Role '${req.user.role}' does not have permission '${permission}'`
        )
      );
    }

    next();
  };
}

/**
 * Middleware: Restrict access to active users only.
 * Must be used after authenticate middleware.
 */
function requireActiveUser(req, res, next) {
  // The user status is checked from DB in the auth service,
  // but we include it in the token for quick checks.
  if (req.user && req.user.status === "inactive") {
    return next(new ForbiddenError("Account is deactivated"));
  }
  next();
}

module.exports = { authorize, requireActiveUser };
