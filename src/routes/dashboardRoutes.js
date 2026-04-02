const { Router } = require("express");
const DashboardController = require("../controllers/dashboardController");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");

const router = Router();

router.use(authenticate);

// Summary — accessible to all authenticated roles
router.get("/", authorize("dashboard:summary"), DashboardController.getFullDashboard);
router.get("/summary", authorize("dashboard:summary"), DashboardController.getSummary);
router.get("/activity", authorize("dashboard:summary"), DashboardController.getRecentActivity);

// Deeper analytics — analyst + admin only
router.get("/categories", authorize("dashboard:insights"), DashboardController.getCategoryBreakdown);
router.get("/trends", authorize("dashboard:trends"), DashboardController.getMonthlyTrends);

module.exports = router;
