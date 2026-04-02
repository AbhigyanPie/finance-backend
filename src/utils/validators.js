const { ValidationError } = require("./errors");

/**
 * Validates that all required fields are present and non-empty.
 * @param {Object} body - Request body
 * @param {string[]} fields - Required field names
 * @throws {ValidationError}
 */
function requireFields(body, fields) {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ""
  );
  if (missing.length > 0) {
    throw new ValidationError(`Missing required fields: ${missing.join(", ")}`, missing);
  }
}

/**
 * Validates email format.
 */
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) {
    throw new ValidationError("Invalid email format");
  }
}

/**
 * Validates that a value is one of the allowed options.
 */
function validateEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw new ValidationError(
      `Invalid ${fieldName}. Must be one of: ${allowed.join(", ")}`
    );
  }
}

/**
 * Validates that amount is a positive number.
 */
function validatePositiveNumber(value, fieldName) {
  const num = Number(value);
  if (isNaN(num) || num <= 0) {
    throw new ValidationError(`${fieldName} must be a positive number`);
  }
  return num;
}

/**
 * Validates date string (YYYY-MM-DD format).
 */
function validateDate(dateStr) {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(dateStr)) {
    throw new ValidationError("Invalid date format. Use YYYY-MM-DD");
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    throw new ValidationError("Invalid date value");
  }
  return dateStr;
}

/**
 * Sanitize pagination params with sensible defaults.
 */
function parsePagination(query) {
  let page = parseInt(query.page, 10) || 1;
  let limit = parseInt(query.limit, 10) || 20;

  if (page < 1) page = 1;
  if (limit < 1) limit = 1;
  if (limit > 100) limit = 100; // cap to prevent abuse

  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

module.exports = {
  requireFields,
  validateEmail,
  validateEnum,
  validatePositiveNumber,
  validateDate,
  parsePagination,
};
