const { getDb, persist } = require("../config/database");
const { v4: uuidv4 } = require("uuid");

/**
 * Helper: Convert sql.js result rows to array of objects.
 */
function toObjects(stmt) {
  const results = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row);
  }
  stmt.free();
  return results;
}

const UserModel = {
  /**
   * Create a new user.
   */
  create({ email, passwordHash, name, role = "viewer" }) {
    const db = getDb();
    const id = uuidv4();
    const now = new Date().toISOString();

    db.run(
      `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
      [id, email, passwordHash, name, role, now, now]
    );
    persist();

    return this.findById(id);
  },

  /**
   * Find user by ID. Returns null if not found.
   */
  findById(id) {
    const db = getDb();
    const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
    stmt.bind([id]);
    const rows = toObjects(stmt);
    return rows[0] || null;
  },

  /**
   * Find user by email. Returns null if not found.
   */
  findByEmail(email) {
    const db = getDb();
    const stmt = db.prepare("SELECT * FROM users WHERE email = ?");
    stmt.bind([email]);
    const rows = toObjects(stmt);
    return rows[0] || null;
  },

  /**
   * List all users with optional filters.
   */
  findAll({ role, status, limit = 20, offset = 0 } = {}) {
    const db = getDb();
    let query = "SELECT id, email, name, role, status, created_at, updated_at FROM users WHERE 1=1";
    const params = [];

    if (role) {
      query += " AND role = ?";
      params.push(role);
    }
    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    // Get total count for pagination
    const countQuery = query.replace(
      /SELECT .* FROM/,
      "SELECT COUNT(*) as total FROM"
    );
    const countStmt = db.prepare(countQuery);
    if (params.length) countStmt.bind(params);
    const countRows = toObjects(countStmt);
    const total = countRows[0]?.total || 0;

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    const stmt = db.prepare(query);
    stmt.bind(params);
    const users = toObjects(stmt);

    return { users, total };
  },

  /**
   * Update user fields. Only updates provided fields.
   */
  update(id, fields) {
    const db = getDb();
    const allowed = ["name", "role", "status", "password_hash"];
    const setClauses = [];
    const params = [];

    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue;
      // Map camelCase to snake_case
      const col = key === "passwordHash" ? "password_hash" : key;
      if (allowed.includes(col)) {
        setClauses.push(`${col} = ?`);
        params.push(value);
      }
    }

    if (setClauses.length === 0) return this.findById(id);

    setClauses.push("updated_at = ?");
    params.push(new Date().toISOString());
    params.push(id);

    db.run(`UPDATE users SET ${setClauses.join(", ")} WHERE id = ?`, params);
    persist();

    return this.findById(id);
  },

  /**
   * Hard delete a user (cascades to records via FK).
   */
  delete(id) {
    const db = getDb();
    db.run("DELETE FROM users WHERE id = ?", [id]);
    persist();
    return true;
  },

  /**
   * Get total user count.
   */
  count() {
    const db = getDb();
    const stmt = db.prepare("SELECT COUNT(*) as total FROM users");
    const rows = toObjects(stmt);
    return rows[0]?.total || 0;
  },
};

module.exports = UserModel;
