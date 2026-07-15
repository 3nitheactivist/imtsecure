# IMTSecure

A computer-based security system for operational management, built for the
Security Department, Institute of Management Technology (IMT), Enugu, Nigeria.
It replaces the department's paper-based incident sheets, staff records, and
master files with a centralized, database-driven system.

## Status

**Phase 1 (complete):** project foundation, authentication, and role-based
access control (RBAC).

Later phases (not yet built): Staff/Personnel Management, Incident/Crime
Reporting, Shift Scheduling, Asset Tracking, Audit Log viewer UI, and PDF
Report Generation.

## Architecture

3-tier architecture:

| Tier | Stack |
| --- | --- |
| Presentation | React 18 + Vite + Tailwind CSS + shadcn/ui + React Router v6 |
| Application | Node.js + Express v5 + JWT auth (httpOnly cookie) |
| Data | PostgreSQL (Neon) + Prisma v6 ORM |

## Folder structure

```
imtsecure/
├── backend/     Express API, Prisma schema, seed script
├── frontend/    React + Vite app
└── README.md
```

## Roles (RBAC)

Derived from the Security Department's org chart:

- **ADMIN** — Head Security / system admin. Full access, manages users, views audit logs.
- **SECURITY_OPERATIONS** — Logs incidents, manages shifts, views assigned assets.
- **INTELLIGENCE_TRAINING** — Views incidents/reports, manages training records.
- **ADMINISTRATION** — Staff records, asset register, report generation.
- **MANAGEMENT** — Read-only dashboards and reports.

## Getting started

### 1. Backend

```
cd backend
npm install
cp .env.example .env   # fill in DATABASE_URL (Neon) and JWT_SECRET
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

Backend runs at `http://localhost:4000`.

### 2. Frontend

```
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173`.

### 3. Log in

Use the seeded admin account (defaults, override in `backend/.env`):

- Email: `admin@imtsecure.test`
- Password: `ChangeMe123!`

You should land on `/dashboard` showing your name, email, and role
(Administrator), proving the auth + RBAC flow works end to end.
