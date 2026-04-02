require("dotenv").config();

const app = require("./app");
const { initializeDatabase } = require("./config/database");

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`\n=======================================`);
      console.log(`  Finance Dashboard API`);
      console.log(`  Running on: http://localhost:${PORT}`);
      console.log(`  Health:     http://localhost:${PORT}/api/health`);
      console.log(`  Env:        ${process.env.NODE_ENV || "development"}`);
      console.log(`=======================================\n`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

startServer();
