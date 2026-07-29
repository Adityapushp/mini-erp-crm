# Mini ERP + CRM Operations Portal

A small ERP/CRM system for a wholesale/distribution company: customers, products/stock,
sales challans, and role-based access for Admin, Sales, Warehouse, and Accounts teams.

# Live Link: https://mini-erp-crm-olive.vercel.app/login

## Architecture

```
mini-erp-crm/
├── backend/     Node.js + TypeScript + Express + Prisma + PostgreSQL (REST API)
└── frontend/    React + TypeScript + Vite (admin UI)
```

**Backend** is organized by module (`auth`, `customers`, `products`, `challans`), each with
its own routes, controller, and Zod validation schema. Auth is JWT-based; roles are enforced
per-route with an `authorize(...roles)` middleware. All business-critical mutations (stock
movements, challan confirm/cancel) run inside Prisma `$transaction` blocks so stock levels
and movement logs never drift apart, and stock is never allowed to go negative.

**Frontend** is a single-page admin app (React Router) with a shared auth context, a
protected-route wrapper that also does role gating, and one page per module. Product/SKU
data is set in monospace and challans render as a "manifest" (a packing-slip-style summary)
as the one distinctive visual element of an otherwise plain, dense operations UI.

### Data model highlights
- `Challan` → `ChallanItem` stores a **snapshot** of product name/SKU/price at the time the
  line was added, so a later edit to a product doesn't rewrite history on old challans.
- Confirming a `DRAFT` challan (or creating one as `CONFIRMED` directly) decrements stock
  and writes a `StockMovement` row per line, atomically. Insufficient stock aborts the whole
  operation with a 400 — no partial confirmation.
- Cancelling a `CONFIRMED` challan reverses the stock it had deducted.

## Prerequisites
- Node.js 18+
- A PostgreSQL database (local, or a free hosted instance — see Deployment below)

## Local setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# edit .env: set DATABASE_URL to your Postgres connection string,
# and set JWT_SECRET to any long random string
npm install
npx prisma migrate dev --name init   # creates tables
npm run seed                          # creates one test user per role
npm run dev                           # http://localhost:4000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # VITE_API_URL should point at the backend, e.g. http://localhost:4000
npm install
npm run dev             # http://localhost:5173
```

Open http://localhost:5173 and log in with any of the seeded accounts below.

## Test login credentials (all roles, seeded by `npm run seed`)

| Role      | Email               | Password      |
|-----------|----------------------|---------------|
| Admin     | admin@erp.test        | Password123!  |
| Sales     | sales@erp.test        | Password123!  |
| Warehouse | warehouse@erp.test    | Password123!  |
| Accounts  | accounts@erp.test     | Password123!  |

## Environment variables

**Backend (`backend/.env`)**
| Var | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signing secret for auth tokens — set a long random value |
| `JWT_EXPIRES_IN` | Token lifetime (default `8h`) |
| `CORS_ORIGIN` | Allowed frontend origin |

**Frontend (`frontend/.env`)**
| Var | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the backend API |

## Role permissions summary
| Action | Admin | Sales | Warehouse | Accounts |
|---|---|---|---|---|
| Manage customers (CRM) | ✅ | ✅ | read-only | read-only |
| Manage products / stock | ✅ | read-only | ✅ | read-only |
| Create / confirm / cancel challans | ✅ | ✅ | read-only | read-only |
| Create new user accounts | ✅ | — | — | — |

## API overview
Full endpoint list and example requests are in `postman_collection.json` (import directly
into Postman or Insomnia). Summary:

- `POST /auth/login`, `POST /auth/register` (Admin only), `GET /auth/me`
- `GET/POST /customers`, `GET/PATCH /customers/:id`, `POST /customers/:id/notes`
- `GET/POST /products`, `GET/PATCH /products/:id`, `POST /products/:id/stock-movements`
- `GET/POST /challans`, `GET /challans/:id`, `PATCH /challans/:id/status`

All list endpoints support `?page=&limit=`; customers/products also support `?search=`.

## Deployment
This was built and tested locally; it is straightforward to deploy on free tiers:
- **Frontend** → Vercel or Netlify (set `VITE_API_URL` to the deployed backend URL)
- **Backend** → Render or Railway (set the env vars above; run `npx prisma migrate deploy`
  as a release/build step)
- **Database** → Supabase, Neon, or Render Postgres (paste the connection string into
  `DATABASE_URL`)

If deploying, update the Postman collection's `{{baseUrl}}` variable and re-share the live
URLs alongside the local setup instructions.

## Known limitations / assumptions
- **Challan numbering** uses a same-day count (`CH-YYYYMMDD-0001`) rather than a DB
  sequence. Under very high concurrent writes this could theoretically collide; the unique
  constraint on `challanNumber` would reject a duplicate insert, and the client can retry.
  A Postgres sequence would be the more robust production fix.
- **Low-stock filtering** on the products list is done in application code (Prisma can't
  compare two columns of the same row in a `where` clause directly), so it's applied after
  fetching a page rather than as a DB-level filter — fine at this scale, would move to a
  raw SQL condition or a generated column at larger scale.
- **No PDF export, S3 image upload, Docker, or CI/CD** are included — these were listed as
  bonus/optional in the brief and were deprioritized in favor of getting all required
  modules working correctly within the time available.
- **Prisma Client generation** requires network access to `binaries.prisma.sh` to download
  its query engine; this is a one-time step (`npx prisma generate`, also run automatically
  by `npm install` via a postinstall hook in most environments) and works normally on a
  regular dev machine or CI runner.
