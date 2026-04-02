const UserService = require("../services/userService");
const { parsePagination, validateEnum } = require("../utils/validators");
const { ROLES } = require("../config/roles");

const UserController = {
  /**
   * GET /api/users
   */
  async listUsers(req, res, next) {
    try {
      const { page, limit, offset } = parsePagination(req.query);
      const { role, status } = req.query;

      if (role) validateEnum(role, Object.values(ROLES), "role");
      if (status) validateEnum(status, ["active", "inactive"], "status");

      const { users, total } = UserService.listUsers({ role, status, limit, offset });

      res.status(200).json({
        success: true,
        data: {
          users,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/users/:id
   */
  async getUser(req, res, next) {
    try {
      const user = UserService.getUser(req.params.id);

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/users/:id
   */
  async updateUser(req, res, next) {
    try {
      const { name, role, status, password } = req.body;

      if (role) validateEnum(role, Object.values(ROLES), "role");
      if (status) validateEnum(status, ["active", "inactive"], "status");

      const user = await UserService.updateUser(
        req.params.id,
        { name, role, status, password },
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * DELETE /api/users/:id
   */
  async deleteUser(req, res, next) {
    try {
      UserService.deleteUser(req.params.id, req.user.id);

      res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = UserController;
