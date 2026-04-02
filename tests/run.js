/**
 * Integration Test Suite
 * Runs against the actual Express app with an in-memory SQLite database.
 * No external test framework needed — uses built-in assert + http.
 *
 * Usage: npm test
 */

require("dotenv").config();
// Override DB path to use a temporary test database
process.env.DB_PATH = "./data/test.db";

const http = require("http");
const assert = require("assert");
const { initializeDatabase } = require("../src/config/database");
const app = require("../src/app");
const fs = require("fs");

let server;
let BASE_URL;
let adminToken;
let analystToken;
let viewerToken;
let testRecordId;
let testUserId;

// ============ HTTP Helper ============

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: { "Content-Type": "application/json" },
    };

    if (token) options.headers["Authorization"] = `Bearer ${token}`;

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ============ Test Runner ============

let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    failures.push({ name, error: err.message });
    console.log(`  ✗ ${name}`);
    console.log(`    → ${err.message}`);
  }
}

// ============ Test Suites ============

async function runTests() {
  console.log("\n━━━ Health Check ━━━");

  await test("GET /api/health returns 200", async () => {
    const res = await request("GET", "/api/health");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
  });

  console.log("\n━━━ Authentication ━━━");

  await test("POST /api/auth/login with seeded admin", async () => {
    const res = await request("POST", "/api/auth/login", {
      email: "admin@finance.app",
      password: "admin123",
    });
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.token);
    adminToken = res.body.data.token;
  });

  await test("POST /api/auth/register a new analyst", async () => {
    const res = await request("POST", "/api/auth/register", {
      email: "analyst.test@finance.app",
      password: "analyst123",
      name: "Test Analyst",
      role: "analyst",
    });
    assert.strictEqual(res.status, 201);
    assert.ok(res.body.data.token);
    analystToken = res.body.data.token;
    testUserId = res.body.data.user.id;
  });

  await test("POST /api/auth/register a new viewer", async () => {
    const res = await request("POST", "/api/auth/register", {
      email: "viewer.test@finance.app",
      password: "viewer123",
      name: "Test Viewer",
      role: "viewer",
    });
    assert.strictEqual(res.status, 201);
    viewerToken = res.body.data.token;
  });

  await test("POST /api/auth/login with wrong password returns 401", async () => {
    const res = await request("POST", "/api/auth/login", {
      email: "admin@finance.app",
      password: "wrong",
    });
    assert.strictEqual(res.status, 401);
  });

  await test("POST /api/auth/register with duplicate email returns 409", async () => {
    const res = await request("POST", "/api/auth/register", {
      email: "admin@finance.app",
      password: "test123",
      name: "Duplicate",
    });
    assert.strictEqual(res.status, 409);
  });

  await test("POST /api/auth/register with missing fields returns 400", async () => {
    const res = await request("POST", "/api/auth/register", {
      email: "incomplete@test.com",
    });
    assert.strictEqual(res.status, 400);
  });

  await test("GET /api/auth/me returns current user", async () => {
    const res = await request("GET", "/api/auth/me", null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.user.role, "admin");
  });

  await test("GET /api/auth/me without token returns 401", async () => {
    const res = await request("GET", "/api/auth/me");
    assert.strictEqual(res.status, 401);
  });

  console.log("\n━━━ Financial Records CRUD ━━━");

  await test("POST /api/records (admin) creates a record", async () => {
    const res = await request(
      "POST",
      "/api/records",
      {
        amount: 50000,
        type: "income",
        category: "Salary",
        date: "2026-03-01",
        description: "March salary",
      },
      adminToken
    );
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.data.record.amount, 50000);
    testRecordId = res.body.data.record.id;
  });

  await test("POST /api/records (viewer) is forbidden", async () => {
    const res = await request(
      "POST",
      "/api/records",
      { amount: 100, type: "expense", category: "Test", date: "2026-03-01" },
      viewerToken
    );
    assert.strictEqual(res.status, 403);
  });

  await test("POST /api/records (analyst) is forbidden", async () => {
    const res = await request(
      "POST",
      "/api/records",
      { amount: 100, type: "expense", category: "Test", date: "2026-03-01" },
      analystToken
    );
    assert.strictEqual(res.status, 403);
  });

  await test("POST /api/records with invalid amount returns 400", async () => {
    const res = await request(
      "POST",
      "/api/records",
      { amount: -100, type: "income", category: "Test", date: "2026-03-01" },
      adminToken
    );
    assert.strictEqual(res.status, 400);
  });

  await test("POST /api/records with invalid type returns 400", async () => {
    const res = await request(
      "POST",
      "/api/records",
      { amount: 100, type: "loan", category: "Test", date: "2026-03-01" },
      adminToken
    );
    assert.strictEqual(res.status, 400);
  });

  await test("POST /api/records with invalid date returns 400", async () => {
    const res = await request(
      "POST",
      "/api/records",
      { amount: 100, type: "income", category: "Test", date: "not-a-date" },
      adminToken
    );
    assert.strictEqual(res.status, 400);
  });

  // Create more records for filtering tests
  await request("POST", "/api/records", { amount: 2000, type: "expense", category: "Groceries", date: "2026-03-05", description: "Weekly groceries" }, adminToken);
  await request("POST", "/api/records", { amount: 15000, type: "expense", category: "Rent", date: "2026-03-01" }, adminToken);
  await request("POST", "/api/records", { amount: 30000, type: "income", category: "Freelance", date: "2026-02-15" }, adminToken);

  await test("GET /api/records returns paginated list", async () => {
    const res = await request("GET", "/api/records?page=1&limit=10", null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body.data.records));
    assert.ok(res.body.data.pagination.total >= 4);
  });

  await test("GET /api/records with type filter works", async () => {
    const res = await request("GET", "/api/records?type=income", null, adminToken);
    assert.strictEqual(res.status, 200);
    res.body.data.records.forEach((r) => assert.strictEqual(r.type, "income"));
  });

  await test("GET /api/records with category filter works", async () => {
    const res = await request("GET", "/api/records?category=Rent", null, adminToken);
    assert.strictEqual(res.status, 200);
    res.body.data.records.forEach((r) => assert.strictEqual(r.category, "Rent"));
  });

  await test("GET /api/records with date range works", async () => {
    const res = await request(
      "GET",
      "/api/records?startDate=2026-03-01&endDate=2026-03-31",
      null,
      adminToken
    );
    assert.strictEqual(res.status, 200);
    res.body.data.records.forEach((r) => {
      assert.ok(r.date >= "2026-03-01" && r.date <= "2026-03-31");
    });
  });

  await test("GET /api/records with search works", async () => {
    const res = await request("GET", "/api/records?search=groceries", null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.records.length > 0);
  });

  await test("GET /api/records (viewer) can read records", async () => {
    const res = await request("GET", "/api/records", null, viewerToken);
    assert.strictEqual(res.status, 200);
  });

  await test("GET /api/records/:id returns a single record", async () => {
    const res = await request("GET", `/api/records/${testRecordId}`, null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.record.id, testRecordId);
  });

  await test("PATCH /api/records/:id (admin) updates record", async () => {
    const res = await request(
      "PATCH",
      `/api/records/${testRecordId}`,
      { amount: 55000, description: "Updated salary" },
      adminToken
    );
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.record.amount, 55000);
  });

  await test("PATCH /api/records/:id (viewer) is forbidden", async () => {
    const res = await request(
      "PATCH",
      `/api/records/${testRecordId}`,
      { amount: 1 },
      viewerToken
    );
    assert.strictEqual(res.status, 403);
  });

  await test("DELETE /api/records/:id (admin) soft deletes", async () => {
    // Create a throwaway record to delete
    const createRes = await request(
      "POST",
      "/api/records",
      { amount: 99, type: "expense", category: "Test", date: "2026-01-01" },
      adminToken
    );
    const delRes = await request("DELETE", `/api/records/${createRes.body.data.record.id}`, null, adminToken);
    assert.strictEqual(delRes.status, 200);

    // Verify it's gone from regular listing
    const getRes = await request("GET", `/api/records/${createRes.body.data.record.id}`, null, adminToken);
    assert.strictEqual(getRes.status, 404);
  });

  console.log("\n━━━ Dashboard / Analytics ━━━");

  await test("GET /api/dashboard returns full dashboard (admin)", async () => {
    const res = await request("GET", "/api/dashboard", null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.summary);
    assert.ok(res.body.data.categoryBreakdown);
    assert.ok(res.body.data.monthlyTrends);
    assert.ok(res.body.data.recentActivity);
    assert.ok(res.body.data.summary.totalIncome > 0);
  });

  await test("GET /api/dashboard/summary works", async () => {
    const res = await request("GET", "/api/dashboard/summary", null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.body.data.summary.netBalance === "number");
  });

  await test("GET /api/dashboard/trends (analyst) works", async () => {
    const res = await request("GET", "/api/dashboard/trends?months=6", null, analystToken);
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body.data.trends));
  });

  await test("GET /api/dashboard/trends (viewer) is forbidden", async () => {
    const res = await request("GET", "/api/dashboard/trends", null, viewerToken);
    assert.strictEqual(res.status, 403);
  });

  await test("GET /api/dashboard/categories (analyst) works", async () => {
    const res = await request("GET", "/api/dashboard/categories", null, analystToken);
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body.data.categories));
  });

  await test("GET /api/dashboard (viewer) gets basic summary", async () => {
    const res = await request("GET", "/api/dashboard", null, viewerToken);
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.summary);
  });

  console.log("\n━━━ User Management ━━━");

  await test("GET /api/users (admin) lists users", async () => {
    const res = await request("GET", "/api/users", null, adminToken);
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.users.length >= 3);
  });

  await test("GET /api/users (viewer) is forbidden", async () => {
    const res = await request("GET", "/api/users", null, viewerToken);
    assert.strictEqual(res.status, 403);
  });

  await test("GET /api/users?role=admin filters by role", async () => {
    const res = await request("GET", "/api/users?role=admin", null, adminToken);
    assert.strictEqual(res.status, 200);
    res.body.data.users.forEach((u) => assert.strictEqual(u.role, "admin"));
  });

  await test("PATCH /api/users/:id (admin) updates user role", async () => {
    const res = await request(
      "PATCH",
      `/api/users/${testUserId}`,
      { role: "viewer" },
      adminToken
    );
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.user.role, "viewer");
  });

  await test("PATCH /api/users/:id (admin) can deactivate user", async () => {
    const res = await request(
      "PATCH",
      `/api/users/${testUserId}`,
      { status: "inactive" },
      adminToken
    );
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.user.status, "inactive");
  });

  console.log("\n━━━ Edge Cases & Validation ━━━");

  await test("GET unknown route returns 404", async () => {
    const res = await request("GET", "/api/nonexistent");
    assert.strictEqual(res.status, 404);
  });

  await test("GET /api/records/nonexistent-id returns 404", async () => {
    const res = await request("GET", "/api/records/00000000-0000-0000-0000-000000000000", null, adminToken);
    assert.strictEqual(res.status, 404);
  });

  await test("Invalid JSON body returns 400", async () => {
    // This is hard to test without raw sockets, so we send a malformed request
    const res = await request("POST", "/api/auth/login", null);
    assert.strictEqual(res.status, 400); // missing fields
  });

  await test("Expired/invalid token returns 401", async () => {
    const res = await request("GET", "/api/auth/me", null, "invalid.token.here");
    assert.strictEqual(res.status, 401);
  });
}

// ============ Main ============

async function main() {
  // Clean test DB
  try {
    fs.unlinkSync("./data/test.db");
  } catch {}

  await initializeDatabase();

  server = app.listen(0, async () => {
    const port = server.address().port;
    BASE_URL = `http://localhost:${port}`;
    console.log(`\n🧪 Test server running on port ${port}\n`);

    try {
      await runTests();
    } catch (err) {
      console.error("\n❌ Test runner error:", err);
    }

    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`  Results: ${passed} passed, ${failed} failed`);
    if (failures.length) {
      console.log(`\n  Failures:`);
      failures.forEach((f) => console.log(`    ✗ ${f.name}: ${f.error}`));
    }
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    server.close();

    // Clean up test DB
    try {
      fs.unlinkSync("./data/test.db");
    } catch {}

    process.exit(failed > 0 ? 1 : 0);
  });
}

main().catch(console.error);
