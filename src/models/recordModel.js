const { getDb, persist } = require("../config/database");
const { v4: uuidv4 } = require("uuid");

function toObjects(stmt) {
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

const RecordModel = {
  /**
   * Create a new financial record.
   */
  create({ userId, amount, type, category, date, description }) {
    const db = getDb();
    const id = uuidv4();
    const now = new Date().toISOString();

    db.run(
      `INSERT INTO financial_records (id, user_id, amount, type, category, date, description, is_deleted, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, userId, amount, type, category, date, description || null, now, now]
    );
    persist();

    return this.findById(id);
  },

  /**
   * Find record by ID (excludes soft-deleted).
   */
  findById(id) {
    const db = getDb();
    const stmt = db.prepare(
      "SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0"
    );
    stmt.bind([id]);
    const rows = toObjects(stmt);
    return rows[0] || null;
  },

  /**
   * List records with filtering, search, and pagination.
   * Soft-deleted records are excluded by default.
   */
  findAll({
    userId,
    type,
    category,
    startDate,
    endDate,
    search,
    limit = 20,
    offset = 0,
    sortBy = "date",
    sortOrder = "DESC",
  } = {}) {
    const db = getDb();
    let query = "SELECT * FROM financial_records WHERE is_deleted = 0";
    const params = [];

    if (userId) {
      query += " AND user_id = ?";
      params.push(userId);
    }
    if (type) {
      query += " AND type = ?";
      params.push(type);
    }
    if (category) {
      query += " AND category = ?";
      params.push(category);
    }
    if (startDate) {
      query += " AND date >= ?";
      params.push(startDate);
    }
    if (endDate) {
      query += " AND date <= ?";
      params.push(endDate);
    }
    if (search) {
      query += " AND (description LIKE ? OR category LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    // Count total matching records
    const countQuery = query.replace("SELECT *", "SELECT COUNT(*) as total");
    const countStmt = db.prepare(countQuery);
    if (params.length) countStmt.bind(params);
    const countRows = toObjects(countStmt);
    const total = countRows[0]?.total || 0;

    // Whitelist sort columns to prevent SQL injection
    const allowedSorts = ["date", "amount", "type", "category", "created_at"];
    const safeSort = allowedSorts.includes(sortBy) ? sortBy : "date";
    const safeOrder = sortOrder.toUpperCase() === "ASC" ? "ASC" : "DESC";

    query += ` ORDER BY ${safeSort} ${safeOrder} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const stmt = db.prepare(query);
    stmt.bind(params);
    const records = toObjects(stmt);

    return { records, total };
  },

  /**
   * Update a record. Only updates provided fields.
   */
  update(id, fields) {
    const db = getDb();
    const allowed = ["amount", "type", "category", "date", "description"];
    const setClauses = [];
    const params = [];

    for (const [key, value] of Object.entries(fields)) {
      if (allowed.includes(key) && value !== undefined) {
        setClauses.push(`${key} = ?`);
        params.push(value);
      }
    }

    if (setClauses.length === 0) return this.findById(id);

    setClauses.push("updated_at = ?");
    params.push(new Date().toISOString());
    params.push(id);

    db.run(
      `UPDATE financial_records SET ${setClauses.join(", ")} WHERE id = ? AND is_deleted = 0`,
      params
    );
    persist();

    return this.findById(id);
  },

  /**
   * Soft delete a record.
   */
  softDelete(id) {
    const db = getDb();
    db.run(
      "UPDATE financial_records SET is_deleted = 1, updated_at = ? WHERE id = ?",
      [new Date().toISOString(), id]
    );
    persist();
    return true;
  },

  /**
   * Get aggregated summary data for the dashboard.
   */
  getSummary({ userId, startDate, endDate } = {}) {
    const db = getDb();
    let whereClause = "WHERE is_deleted = 0";
    const params = [];

    if (userId) {
      whereClause += " AND user_id = ?";
      params.push(userId);
    }
    if (startDate) {
      whereClause += " AND date >= ?";
      params.push(startDate);
    }
    if (endDate) {
      whereClause += " AND date <= ?";
      params.push(endDate);
    }

    // Total income & expenses
    const summaryStmt = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
        COUNT(*) as total_records
      FROM financial_records ${whereClause}
    `);
    if (params.length) summaryStmt.bind(params);
    const summaryRows = toObjects(summaryStmt);
    const summary = summaryRows[0];

    return {
      totalIncome: summary.total_income,
      totalExpenses: summary.total_expenses,
      netBalance: summary.total_income - summary.total_expenses,
      totalRecords: summary.total_records,
    };
  },

  /**
   * Get category-wise breakdown.
   */
  getCategoryBreakdown({ userId, type, startDate, endDate } = {}) {
    const db = getDb();
    let whereClause = "WHERE is_deleted = 0";
    const params = [];

    if (userId) {
      whereClause += " AND user_id = ?";
      params.push(userId);
    }
    if (type) {
      whereClause += " AND type = ?";
      params.push(type);
    }
    if (startDate) {
      whereClause += " AND date >= ?";
      params.push(startDate);
    }
    if (endDate) {
      whereClause += " AND date <= ?";
      params.push(endDate);
    }

    const stmt = db.prepare(`
      SELECT category, type,
        SUM(amount) as total_amount,
        COUNT(*) as count
      FROM financial_records ${whereClause}
      GROUP BY category, type
      ORDER BY total_amount DESC
    `);
    if (params.length) stmt.bind(params);
    return toObjects(stmt);
  },

  /**
   * Get monthly trends (grouped by year-month).
   */
  getMonthlyTrends({ userId, months = 12 } = {}) {
    const db = getDb();
    let whereClause = "WHERE is_deleted = 0";
    const params = [];

    if (userId) {
      whereClause += " AND user_id = ?";
      params.push(userId);
    }

    const stmt = db.prepare(`
      SELECT
        strftime('%Y-%m', date) as month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses,
        SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) as net
      FROM financial_records ${whereClause}
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month DESC
      LIMIT ?
    `);
    params.push(months);
    stmt.bind(params);
    return toObjects(stmt);
  },

  /**
   * Get recent activity (last N records).
   */
  getRecentActivity({ limit = 10 } = {}) {
    const db = getDb();
    const stmt = db.prepare(`
      SELECT fr.*, u.name as user_name
      FROM financial_records fr
      JOIN users u ON fr.user_id = u.id
      WHERE fr.is_deleted = 0
      ORDER BY fr.created_at DESC
      LIMIT ?
    `);
    stmt.bind([limit]);
    return toObjects(stmt);
  },

  /**
   * Get distinct categories in use.
   */
  getCategories() {
    const db = getDb();
    const stmt = db.prepare(
      "SELECT DISTINCT category FROM financial_records WHERE is_deleted = 0 ORDER BY category"
    );
    return toObjects(stmt).map((r) => r.category);
  },
};

module.exports = RecordModel;
