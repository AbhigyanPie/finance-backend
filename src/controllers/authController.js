const AuthService = require("../services/authService");
const { requireFields, validateEmail } = require("../utils/validators");

const AuthController = {
  /**
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { email, password, name, role } = req.body;
      requireFields(req.body, ["email", "password", "name"]);
      validateEmail(email);

      const result = await AuthService.register({ email, password, name, role });

      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      requireFields(req.body, ["email", "password"]);

      const result = await AuthService.login({ email, password });

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/auth/me
   */
  async getProfile(req, res, next) {
    try {
      const user = AuthService.getProfile(req.user.id);

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = AuthController;
