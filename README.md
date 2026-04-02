# Finance Dashboard Backend API

A backend system for a finance dashboard with role-based access control, financial records management, and analytics APIs. Built with Node.js, Express, and SQLite.

## Table of Contents

- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Access Control](#access-control)
- [Design Decisions & Assumptions](#design-decisions--assumptions)
- [Testing](#testing)

---

## Architecture

The application follows a **layered architecture** with clear separation of concerns:

```
Routes → Middleware → Controllers → Services → Models → Database
```

| Layer | Responsibility |
|---|---|
| **Routes** | HTTP method + path mapping, middleware chaining |
| **Middleware** | Authentication (JWT), Authorization (RBAC), error handling, rate limiting |
| **Controllers** | Request parsing, input validation, response formatting |
| **Services** | Business logic, access rules, data orchestration |
| **Models** | Data access, SQL queries, persistence |

This separation ensures that business logic is not coupled to HTTP concerns, making it testable and maintainable.

---

## Quick Start

### Prerequisites

- Node.js >= 18

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create .env file (optional — defaults are provided)
cp .env.example .env  # or use the included .env

# 3. Seed sample data
npm run seed

# 4. Start the server
npm start
```

The server starts at `http://localhost:3000`.

### Default Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@finance.app` | `password123` |
| Analyst | `analyst@finance.app` | `password123` |
| Viewer | `viewer@finance.app` | `password123` |

### Run Tests

```bash
npm test
```

Runs 40 integration tests covering all endpoints, RBAC, validation, and edge cases.

---

## Project Structure

```
src/
├── config/
│   ├── database.js       # SQLite initialization, schema, seeding
│   └── roles.js          # RBAC permission matrix
├── middleware/
│   ├── auth.js           # JWT authentication
│   ├── authorize.js      # Permission-based authorization
│   └── errorHandler.js   # Global error handler
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── recordController.js
│   └── dashboardController.js
├── services/
│   ├── authService.js       # Login, register, profile
│   ├── userService.js       # User CRUD + safety checks
│   ├── recordService.js     # Financial records CRUD
│   └── dashboardService.js  # Aggregation & analytics
├── models/
│   ├── userModel.js         # User data access
│   └── recordModel.js       # Record data access + analytics queries
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── recordRoutes.js
│   └── dashboardRoutes.js
├── utils/
│   ├── errors.js            # Custom error classes
│   └── validators.js        # Input validation helpers
├── app.js                   # Express app setup
├── server.js                # Entry point
└── seed.js                  # Sample data generator
tests/
└── run.js                   # Integration test suite (40 tests)
```

---

## API Documentation

All responses follow a consistent envelope:

```json
{
  "success": true,
  "message": "Optional message",
  "data": { ... }
}
```

Error responses:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error",
    "details": ["field1", "field2"]
  }
}
```

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Login, receive JWT |
| `GET` | `/api/auth/me` | Yes | Get current user profile |

**Register:**
```json
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "securepass",
  "name": "John Doe",
  "role": "viewer"       // optional, defaults to "viewer"
}
```

**Login:**
```json
POST /api/auth/login
{
  "email": "admin@finance.app",
  "password": "password123"
}
// Response includes: { data: { user: {...}, token: "eyJ..." } }
```

Use the token in subsequent requests:
```
Authorization: Bearer <token>
```

### Financial Records

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/api/records` | All | List records (paginated, filterable) |
| `GET` | `/api/records/categories` | All | Get distinct categories |
| `GET` | `/api/records/:id` | All | Get single record |
| `POST` | `/api/records` | Admin | Create a record |
| `PATCH` | `/api/records/:id` | Admin | Update a record |
| `DELETE` | `/api/records/:id` | Admin | Soft delete a record |

**Query Parameters for `GET /api/records`:**

| Param | Type | Example | Description |
|---|---|---|---|
| `type` | string | `income` or `expense` | Filter by transaction type |
| `category` | string | `Salary` | Filter by category |
| `startDate` | string | `2025-01-01` | Filter from date (YYYY-MM-DD) |
| `endDate` | string | `2025-12-31` | Filter to date (YYYY-MM-DD) |
| `search` | string | `groceries` | Search in description and category |
| `sortBy` | string | `amount` | Sort field: date, amount, type, category, created_at |
| `sortOrder` | string | `ASC` | ASC or DESC (default DESC) |
| `page` | number | `1` | Page number (default 1) |
| `limit` | number | `20` | Items per page (default 20, max 100) |

**Create Record:**
```json
POST /api/records
{
  "amount": 50000,
  "type": "income",
  "category": "Salary",
  "date": "2025-03-01",
  "description": "March salary"   // optional
}
```

### Dashboard / Analytics

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/api/dashboard` | All | Full dashboard in one call |
| `GET` | `/api/dashboard/summary` | All | Income, expenses, net balance |
| `GET` | `/api/dashboard/activity` | All | Recent transactions |
| `GET` | `/api/dashboard/categories` | Admin, Analyst | Category-wise breakdown |
| `GET` | `/api/dashboard/trends` | Admin, Analyst | Monthly income/expense trends |

All dashboard endpoints accept optional `startDate` and `endDate` query params for filtering.

**Full Dashboard Response (`GET /api/dashboard`):**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalIncome": 540000,
      "totalExpenses": 185000,
      "netBalance": 355000,
      "totalRecords": 150
    },
    "categoryBreakdown": [
      { "category": "Salary", "income": 480000, "expenses": 0, "count": 12 },
      { "category": "Rent", "income": 0, "expenses": 120000, "count": 12 }
    ],
    "monthlyTrends": [
      { "month": "2025-03", "income": 65000, "expenses": 28000, "net": 37000 }
    ],
    "recentActivity": [ ... ],
    "totalUsers": 3
  }
}
```

### User Management (Admin only)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/api/users` | Admin | List users (filterable by role, status) |
| `GET` | `/api/users/:id` | Admin | Get a single user |
| `PATCH` | `/api/users/:id` | Admin | Update user role, status, name |
| `DELETE` | `/api/users/:id` | Admin | Delete a user |

### Health Check

```
GET /api/health → 200 OK
```

---

## Access Control

The RBAC system is defined centrally in `src/config/roles.js` and enforced via middleware.

### Permission Matrix

| Permission | Viewer | Analyst | Admin |
|---|:---:|:---:|:---:|
| View records | ✓ | ✓ | ✓ |
| View dashboard summary | ✓ | ✓ | ✓ |
| View trends & insights | ✗ | ✓ | ✓ |
| Create/update/delete records | ✗ | ✗ | ✓ |
| Manage users | ✗ | ✗ | ✓ |

### Implementation

- **Authentication:** JWT tokens issued at login, verified via `authenticate` middleware
- **Authorization:** `authorize("permission:string")` middleware checks user role against the permission matrix
- **Safety guards:** Admins cannot deactivate themselves or change their own role

---

## Design Decisions & Assumptions

### Why SQLite?

For a backend assessment, SQLite provides real relational database behavior (foreign keys, indexes, aggregation queries) without requiring external infrastructure. The schema, queries, and data modeling principles transfer directly to PostgreSQL or MySQL.

### Why sql.js instead of better-sqlite3?

`better-sqlite3` requires native compilation (node-gyp), which can fail in environments without a C++ toolchain. `sql.js` is a pure JavaScript SQLite implementation compiled from C via Emscripten — zero native dependencies, works everywhere.

### Soft Deletes

Financial records use soft deletion (`is_deleted` flag) because financial data should generally be recoverable. All queries filter out soft-deleted records by default.

### Centralized Permission Matrix

Rather than scattering role checks across controllers, permissions are defined in a single configuration file (`roles.js`). Adding a new role or changing permissions requires editing one file, not hunting through dozens of route handlers.

### Consistent Error Responses

Custom error classes (`ValidationError`, `ForbiddenError`, etc.) map to HTTP status codes and are caught by a global error handler. This ensures every error response has the same JSON structure, making the API predictable for frontend consumers.

### Input Validation at Controller Level

Validation happens in controllers (closest to the request) using utility functions, keeping services focused on business logic. This follows the principle that invalid data should be rejected as early as possible.

### Pagination on All List Endpoints

All list endpoints return `{ data, pagination: { page, limit, total, totalPages } }`. This ensures the frontend can implement pagination without guessing. The max limit is capped at 100 to prevent abuse.

### Assumptions

- All amounts are in a single currency (no multi-currency support needed)
- Dates are stored as ISO strings in YYYY-MM-DD format
- User registration is open (in production, you'd restrict this or use invitations)
- The seed script clears and re-creates all data — not idempotent by design

---

## Testing

The test suite (`tests/run.js`) is a lightweight integration test framework (no external dependencies) that:

1. Boots the server on a random port with a separate test database
2. Tests all 40 scenarios across auth, CRUD, RBAC, validation, and edge cases
3. Cleans up the test database after completion

```bash
npm test
```

```
Results: 40 passed, 0 failed
```

### What's Tested

- **Auth:** Login, register, duplicate email, wrong password, missing fields, invalid email, token validation
- **Records:** Create, read, update, soft delete, filtering (type/category/date/search), pagination
- **RBAC:** Viewer blocked from writes, analyst blocked from admin actions, proper 403 responses
- **Dashboard:** Summary, trends, category breakdown, recent activity, date range filtering
- **Users:** List, get, update role/status, admin self-protection guards
- **Edge cases:** 404 handling, invalid JSON, expired tokens, non-existent resources

---

## Optional Enhancements Included

- ✅ JWT-based authentication
- ✅ Pagination on all list endpoints
- ✅ Search support (description + category)
- ✅ Soft delete for financial records
- ✅ Rate limiting (100 req/15min general, 20 req/15min on login)
- ✅ Integration tests (40 tests, 0 dependencies)
- ✅ Comprehensive API documentation
- ✅ Security headers via Helmet
- ✅ CORS support
- ✅ Seed script for demo data

---

## Tech Stack

| Component | Choice |
|---|---|
| Runtime | Node.js |
| Framework | Express |
| Database | SQLite (via sql.js) |
| Authentication | JWT (jsonwebtoken) |
| Password Hashing | bcryptjs |
| Security | Helmet, CORS, express-rate-limit |
| IDs | UUID v4 |
# finance-backend
