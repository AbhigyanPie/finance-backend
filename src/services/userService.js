const bcrypt = require("bcryptjs");
const UserModel = require("../models/userModel");
const { NotFoundError, ConflictError, ValidationError } = require("../utils/errors");

const SALT_ROUNDS = 10;

const UserService = {
  /**
   * List all users (admin only).
   */
  listUsers(filters) {
    return UserModel.findAll(filters);
  },

  /**
   * Get a single user by ID.
   */
  getUser(id) {
    const user = UserModel.findById(id);
    if (!user) throw new NotFoundError("User");

    const { password_hash, ...safe } = user;
    return safe;
  },

  /**
   * Update a user's profile or role.
   */
  async updateUser(id, fields, requestingUserId) {
    const user = UserModel.findById(id);
    if (!user) throw new NotFoundError("User");

    // Prevent admin from deactivating themselves
    if (id === requestingUserId && fields.status === "inactive") {
      throw new ValidationError("You cannot deactivate your own account");
    }

    // Prevent admin from downgrading their own role
    if (id === requestingUserId && fields.role && fields.role !== user.role) {
      throw new ValidationError("You cannot change your own role");
    }

    // Hash new password if provided
    if (fields.password) {
      if (fields.password.length < 6) {
        throw new ValidationError("Password must be at least 6 characters");
      }
      fields.password_hash = await bcrypt.hash(fields.password, SALT_ROUNDS);
      delete fields.password;
    }

    // Check email uniqueness if changing
    if (fields.email && fields.email !== user.email) {
      const existing = UserModel.findByEmail(fields.email);
      if (existing) throw new ConflictError("Email already in use");
    }

    const updated = UserModel.update(id, fields);
    const { password_hash, ...safe } = updated;
    return safe;
  },

  /**
   * Delete a user.
   */
  deleteUser(id, requestingUserId) {
    const user = UserModel.findById(id);
    if (!user) throw new NotFoundError("User");

    if (id === requestingUserId) {
      throw new ValidationError("You cannot delete your own account");
    }

    return UserModel.delete(id);
  },
};

module.exports = UserService;
