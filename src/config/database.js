const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.resolve(process.env.DB_PATH || "./data/finance.db");

let db = null;

/**
 * Initialize SQLite database with sql.js
 * Creates tables if they don't exist and seeds default admin user.
 */
async function initializeDatabase() {
  const SQL = await initSqlJs();

  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Load existing DB or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Enable WAL-like behavior and foreign keys
  db.run("PRAGMA journal_mode = DELETE;");
  db.run("PRAGMA foreign_keys = ON;");

  createTables();
  seedDefaultData();
  persist();

  console.log(`[DB] SQLite database initialized at ${DB_PATH}`);
  return db;
}

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin', 'analyst', 'viewer')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS financial_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      category TEXT NOT NULL,
      date TEXT NOT NULL,
      description TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Index for common query patterns
  db.run(`CREATE INDEX IF NOT EXISTS idx_records_user_id ON financial_records(user_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_records_type ON financial_records(type);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_records_category ON financial_records(category);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_records_date ON financial_records(date);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_records_soft_delete ON financial_records(is_deleted);`);
}

function seedDefaultData() {
  const result = db.exec("SELECT COUNT(*) as count FROM users");
  const count = result[0]?.values[0]?.[0] || 0;

  if (count === 0) {
    // bcryptjs hash of "admin123" — pre-computed for seeding
    const bcrypt = require("bcryptjs");
    const hash = bcrypt.hashSync("admin123", 10);
    const { v4: uuidv4 } = require("uuid");

    const adminId = uuidv4();
    db.run(
      `INSERT INTO users (id, email, password_hash, name, role, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [adminId, "admin@finance.app", hash, "System Admin", "admin", "active"]
    );

    console.log("[DB] Seeded default admin user: admin@finance.app / admin123");
  }
}

/**
 * Persist in-memory database to disk.
 * Called after write operations.
 */
function persist() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function getDb() {
  if (!db) {
    throw new Error("Database not initialized. Call initializeDatabase() first.");
  }
  return db;
}

module.exports = { initializeDatabase, getDb, persist };
