/**
 * Role-Based Access Control (RBAC) Configuration
 *
 * Defines permissions for each role in the system.
 * Permissions follow the pattern: resource:action
 *
 * Roles hierarchy: admin > analyst > viewer
 */

const ROLES = {
  ADMIN: "admin",
  ANALYST: "analyst",
  VIEWER: "viewer",
};

const PERMISSIONS = {
  // User management
  "users:create": [ROLES.ADMIN],
  "users:read": [ROLES.ADMIN],
  "users:update": [ROLES.ADMIN],
  "users:delete": [ROLES.ADMIN],

  // Financial records
  "records:create": [ROLES.ADMIN],
  "records:read": [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],
  "records:update": [ROLES.ADMIN],
  "records:delete": [ROLES.ADMIN],

  // Dashboard / analytics
  "dashboard:summary": [ROLES.ADMIN, ROLES.ANALYST, ROLES.VIEWER],
  "dashboard:trends": [ROLES.ADMIN, ROLES.ANALYST],
  "dashboard:insights": [ROLES.ADMIN, ROLES.ANALYST],
};

/**
 * Check if a role has a specific permission.
 * @param {string} role - User's role
 * @param {string} permission - Permission string (e.g., "records:create")
 * @returns {boolean}
 */
function hasPermission(role, permission) {
  const allowed = PERMISSIONS[permission];
  if (!allowed) return false;
  return allowed.includes(role);
}

module.exports = { ROLES, PERMISSIONS, hasPermission };
