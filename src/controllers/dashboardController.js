const DashboardService = require("../services/dashboardService");

const DashboardController = {
  /**
   * GET /api/dashboard
   * Returns complete dashboard payload in a single request.
   */
  async getFullDashboard(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const dashboard = DashboardService.getFullDashboard({ startDate, endDate });

      res.status(200).json({
        success: true,
        data: dashboard,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/dashboard/summary
   */
  async getSummary(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const summary = DashboardService.getSummary({ startDate, endDate });

      res.status(200).json({
        success: true,
        data: { summary },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/dashboard/categories
   */
  async getCategoryBreakdown(req, res, next) {
    try {
      const { type, startDate, endDate } = req.query;
      const breakdown = DashboardService.getCategoryBreakdown({ type, startDate, endDate });

      res.status(200).json({
        success: true,
        data: { categories: breakdown },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/dashboard/trends
   */
  async getMonthlyTrends(req, res, next) {
    try {
      const months = parseInt(req.query.months, 10) || 12;
      const trends = DashboardService.getMonthlyTrends({ months });

      res.status(200).json({
        success: true,
        data: { trends },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/dashboard/activity
   */
  async getRecentActivity(req, res, next) {
    try {
      const limit = parseInt(req.query.limit, 10) || 10;
      const activity = DashboardService.getRecentActivity(Math.min(limit, 50));

      res.status(200).json({
        success: true,
        data: { activity },
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = DashboardController;
