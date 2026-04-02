const bcrypt = require("bcryptjs");
const UserModel = require("../models/userModel");
const { generateToken } = require("../middleware/auth");
const { AuthenticationError, ConflictError, ValidationError } = require("../utils/errors");

const SALT_ROUNDS = 10;

const AuthService = {
  /**
   * Register a new user.
   * Only admins can create users with elevated roles (enforced at route level).
   */
  async register({ email, password, name, role = "viewer" }) {
    if (password.length < 6) {
      throw new ValidationError("Password must be at least 6 characters");
    }

    const existing = UserModel.findByEmail(email);
    if (existing) {
      throw new ConflictError("A user with this email already exists");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = UserModel.create({ email, passwordHash, name, role });

    const token = generateToken(user);
    return {
      user: sanitizeUser(user),
      token,
    };
  },

  /**
   * Authenticate user with email and password.
   */
  async login({ email, password }) {
    const user = UserModel.findByEmail(email);
    if (!user) {
      throw new AuthenticationError("Invalid email or password");
    }

    if (user.status === "inactive") {
      throw new AuthenticationError("Account is deactivated. Contact an administrator.");
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new AuthenticationError("Invalid email or password");
    }

    const token = generateToken(user);
    return {
      user: sanitizeUser(user),
      token,
    };
  },

  /**
   * Get current user's profile from token data.
   */
  getProfile(userId) {
    const user = UserModel.findById(userId);
    if (!user) {
      throw new AuthenticationError("User not found");
    }
    return sanitizeUser(user);
  },
};

/**
 * Strip sensitive fields before sending to client.
 */
function sanitizeUser(user) {
  const { password_hash, ...safe } = user;
  return safe;
}

module.exports = AuthService;
