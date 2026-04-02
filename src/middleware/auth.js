const jwt = require("jsonwebtoken");
const { AuthenticationError } = require("../utils/errors");

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret";

/**
 * Middleware: Authenticate request via Bearer token.
 * Attaches decoded user payload to req.user on success.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AuthenticationError("Missing or malformed Authorization header"));
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, email, role }
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new AuthenticationError("Token has expired"));
    }
    return next(new AuthenticationError("Invalid token"));
  }
}

/**
 * Generate a JWT for a user.
 */
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
  );
}

module.exports = { authenticate, generateToken };
