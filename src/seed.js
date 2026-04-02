/**
 * Seed script: Populates the database with sample users and financial records
 * for testing and demonstration purposes.
 *
 * Usage: node src/seed.js
 */

require("dotenv").config();

const { initializeDatabase, getDb, persist } = require("./config/database");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const CATEGORIES_INCOME = ["Salary", "Freelance", "Investments", "Refund", "Other Income"];
const CATEGORIES_EXPENSE = [
  "Rent",
  "Groceries",
  "Utilities",
  "Transport",
  "Entertainment",
  "Healthcare",
  "Insurance",
  "Education",
  "Dining Out",
  "Shopping",
  "Subscriptions",
];

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomAmount(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function randomDate(startMonth, endMonth) {
  // Generate dates from 2025-01 to 2026-03
  const year = startMonth <= 12 ? 2025 : 2026;
  const month = startMonth <= 12 ? startMonth : startMonth - 12;
  const day = Math.floor(Math.random() * 28) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

async function seed() {
  await initializeDatabase();
  const db = getDb();

  console.log("\n[SEED] Clearing existing records...");
  db.run("DELETE FROM financial_records");
  db.run("DELETE FROM users");

  console.log("[SEED] Creating users...");
  const passwordHash = bcrypt.hashSync("password123", 10);

  const users = [
    { id: uuidv4(), email: "admin@finance.app", name: "Abhigyan Tripathi", role: "admin" },
    { id: uuidv4(), email: "analyst@finance.app", name: "Priya Sharma", role: "analyst" },
    { id: uuidv4(), email: "viewer@finance.app", name: "Rahul Verma", role: "viewer" },
  ];

  for (const u of users) {
    db.run(
      `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'active', datetime('now'), datetime('now'))`,
      [u.id, u.email, passwordHash, u.name, u.role]
    );
  }

  console.log("[SEED] Creating financial records...");
  let recordCount = 0;

  // Generate ~150 records spread across 15 months
  for (let monthOffset = 1; monthOffset <= 15; monthOffset++) {
    // 2-3 income records per month
    const incomeCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < incomeCount; i++) {
      const category = randomFrom(CATEGORIES_INCOME);
      const amount = category === "Salary" ? randomAmount(40000, 80000) : randomAmount(1000, 20000);
      db.run(
        `INSERT INTO financial_records (id, user_id, amount, type, category, date, description, is_deleted, created_at, updated_at)
         VALUES (?, ?, ?, 'income', ?, ?, ?, 0, datetime('now'), datetime('now'))`,
        [
          uuidv4(),
          randomFrom(users).id,
          amount,
          category,
          randomDate(monthOffset, monthOffset),
          `${category} payment for ${randomDate(monthOffset, monthOffset).substring(0, 7)}`,
        ]
      );
      recordCount++;
    }

    // 5-10 expense records per month
    const expenseCount = 5 + Math.floor(Math.random() * 6);
    for (let i = 0; i < expenseCount; i++) {
      const category = randomFrom(CATEGORIES_EXPENSE);
      let amount;
      switch (category) {
        case "Rent":
          amount = randomAmount(15000, 30000);
          break;
        case "Insurance":
          amount = randomAmount(2000, 8000);
          break;
        case "Groceries":
          amount = randomAmount(2000, 8000);
          break;
        default:
          amount = randomAmount(200, 5000);
      }

      db.run(
        `INSERT INTO financial_records (id, user_id, amount, type, category, date, description, is_deleted, created_at, updated_at)
         VALUES (?, ?, ?, 'expense', ?, ?, ?, 0, datetime('now'), datetime('now'))`,
        [
          uuidv4(),
          randomFrom(users).id,
          amount,
          category,
          randomDate(monthOffset, monthOffset),
          `${category} — ${["Monthly", "Quarterly", "One-time", "Recurring"][Math.floor(Math.random() * 4)]}`,
        ]
      );
      recordCount++;
    }
  }

  persist();

  console.log(`\n[SEED] Done! Created:`);
  console.log(`  - ${users.length} users`);
  console.log(`  - ${recordCount} financial records`);
  console.log(`\n[SEED] Login credentials (all passwords: "password123"):`);
  for (const u of users) {
    console.log(`  ${u.role.padEnd(8)} → ${u.email}`);
  }
  console.log();
}

seed().catch(console.error);
