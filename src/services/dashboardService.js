const RecordModel = require("../models/recordModel");
const UserModel = require("../models/userModel");

const DashboardService = {
  /**
   * Get high-level financial summary.
   * Includes total income, expenses, net balance, and record count.
   */
  getSummary(filters = {}) {
    return RecordModel.getSummary(filters);
  },

  /**
   * Get category-wise breakdown of income/expenses.
   */
  getCategoryBreakdown(filters = {}) {
    const raw = RecordModel.getCategoryBreakdown(filters);

    // Group by category for cleaner response
    const grouped = {};
    for (const row of raw) {
      if (!grouped[row.category]) {
        grouped[row.category] = { category: row.category, income: 0, expenses: 0, count: 0 };
      }
      if (row.type === "income") {
        grouped[row.category].income = row.total_amount;
      } else {
        grouped[row.category].expenses = row.total_amount;
      }
      grouped[row.category].count += row.count;
    }

    return Object.values(grouped).sort((a, b) => (b.income + b.expenses) - (a.income + a.expenses));
  },

  /**
   * Get monthly income/expense trends.
   */
  getMonthlyTrends(filters = {}) {
    return RecordModel.getMonthlyTrends(filters);
  },

  /**
   * Get recent activity feed.
   */
  getRecentActivity(limit = 10) {
    return RecordModel.getRecentActivity({ limit });
  },

  /**
   * Get a full dashboard payload — combines multiple summaries
   * into a single response to reduce round trips.
   */
  getFullDashboard(filters = {}) {
    const summary = this.getSummary(filters);
    const categoryBreakdown = this.getCategoryBreakdown(filters);
    const monthlyTrends = this.getMonthlyTrends({ ...filters, months: 12 });
    const recentActivity = this.getRecentActivity(5);
    const totalUsers = UserModel.count();

    return {
      summary,
      categoryBreakdown,
      monthlyTrends,
      recentActivity,
      totalUsers,
    };
  },
};

module.exports = DashboardService;
