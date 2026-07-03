# EventHub — Event Registration System

> **Arabic version:** [`README.ar.md`](./README.ar.md)  
> **النسخة العربية:** [`README.ar.md`](./README.ar.md)

A full-stack event registration and management platform built with **Express.js**, **React**, **Prisma**, and **PostgreSQL**. Features user authentication, role-based access control (Attendee / Organizer / Admin), event CRUD, registration with capacity management, email notifications, analytics dashboards, and CSV/PDF report generation.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
- [Configuration](#configuration)
- [Database](#database)
- [Running the App](#running-the-app)
- [Testing](#testing)
- [API Reference](#api-reference)
- [Frontend Pages](#frontend-pages)
- [Roles & Permissions](#roles--permissions)
- [Scripts Reference](#scripts-reference)

---

## Tech Stack

### Backend (`backend/`)

| Technology | Purpose |
|---|---|
| **Express** v5 | HTTP server & routing |
| **TypeScript** v6 | Type safety |
| **Prisma** v6.5 | ORM & database migrations |
| **PostgreSQL** (pgvector/pgvector:pg16) | Database |
| **Zod** v4 | Request validation |
| **JWT** (jsonwebtoken) | Authentication (access + refresh tokens) |
| **Bull** v4 | Job queue (with in-memory fallback) |
| **Nodemailer** | Email sending |
| **PDFKit** | PDF report generation |
| **Vitest** | Testing framework |
| **Helmet / CORS / Morgan** | Security & logging |
| **express-rate-limit** | API rate limiting |

### Frontend (`event-registration-frontend/`)

| Technology | Purpose |
|---|---|
| **React** v19 | UI library |
| **Vite** v8 | Build tool & dev server |
| **TypeScript** v6 | Type safety |
| **Tailwind CSS** v4 | Utility-first CSS |
| **React Query** (TanStack) v5 | Server state management |
| **React Router** v7 | Client-side routing |
| **React Hook Form** | Form management |
| **Zod** v4 | Schema validation |
| **Recharts** | Analytics charts |
| **Axios** | HTTP client |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Vite + React)                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │   Pages   │  │   Hooks  │  │   API    │  │Contexts │ │
│  │ (Routing) │  │(ReactQry)│  │ (Axios)  │  │  (Auth) │ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘ │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP (JSON)
┌──────────────────────▼──────────────────────────────────┐
│                   Backend (Express)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐│
│  │  Routes   │  │Controllers│  │ Services │  │Middleware││
│  │ (Routers) │  │(Handlers) │  │ (BizLog.)│  │ (Auth,   ││
│  │           │  │           │  │          │  │  RateLmt)││
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘│
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐│
│  │ Schemas  │  │Repositori│  │   Jobs    │  │   Utils   ││
│  │ (Zod)    │  │ (Prisma) │  │ (Bull)   │  │ (Errors,  ││
│  │          │  │          │  │          │  │  Helpers) ││
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘│
└──────────────────────┬──────────────────────────────────┘
                       │ SQL
┌──────────────────────▼──────────────────────────────────┐
│                  PostgreSQL Database                       │
│  ┌──────┐ ┌──────┐ ┌──────────┐ ┌────┐ ┌──────────┐   │
│  │ User │ │Event │ │Registration│ │Noti│ │Analytics │   │
│  └──────┘ └──────┘ └──────────┘ └────┘ └──────────┘   │
└─────────────────────────────────────────────────────────┘
```

**Request flow:** HTTP → Express → Rate Limiter → Routes → Auth Middleware → Controller → (Schema Validation) → Service → Repository → Prisma → PostgreSQL → JSON Response.

**Queue pattern:** Bull job queue for async tasks (email sending, report generation). Falls back to in-memory queue when Redis is unavailable.

---

## Features

### Authentication
- Register with email/password/name
- Login with email + password
- JWT access tokens (15 min) + refresh tokens (7 days)
- Token refresh endpoint
- Profile management (update name, password)

### Events
- Create events (ORGANIZER / ADMIN)
- Edit & delete own events
- List events with pagination, search, date filtering
- Public event detail page with capacity indicator
- Organizer dashboard with registrations list per event

### Registration
- Register for events with capacity check
- Cancel registration
- Duplicate prevention (409 on double-register)
- Re-register after cancellation (updates status back to CONFIRMED)
- View personal registrations (paginated, filterable by status)

### Email Notifications
- Automatic confirmation email on registration
- Automatic cancellation notice on cancel
- Admin-managed email templates (CRUD) with variables
- Notification inbox for each user
- Queue-based delivery with status tracking (QUEUED → SENT / FAILED)

### Analytics & Reporting
- Event dashboard: capacity utilization, registrations over time
- Daily registration trends
- CSV / PDF export via background queue
- Admin system-wide statistics (total users, events, registrations, notifications)

### Admin Features
- Manage all email templates
- View system analytics
- Promote users (ATTENDEE → ORGANIZER → ADMIN)
- List all users with pagination and role filtering

---

## Project Structure

```
EventHub/
├── backend/                         # Express API server
│   ├── prisma/
│   │   ├── schema.prisma            # Database schema
│   │   ├── migrations/              # Migration history
│   │   └── seed.ts                  # Admin seeder
│   ├── src/
│   │   ├── app.ts                   # Express app setup
│   │   ├── index.ts                 # Server entry point
│   │   ├── config/
│   │   │   ├── database.ts          # Prisma client
│   │   │   ├── env.ts               # Env validation (Zod)
│   │   │   └── queue.ts             # Bull queue setup
│   │   ├── controllers/             # Route handlers
│   │   ├── middleware/               # Auth, validation, errors
│   │   ├── repositories/            # Data access layer
│   │   ├── routes/                  # Route definitions
│   │   ├── schemas/                 # Zod validation schemas
│   │   ├── services/                # Business logic
│   │   ├── jobs/                    # Bull queue workers
│   │   ├── types/                   # TypeScript types
│   │   └── utils/                   # Errors, helpers
│   ├── tests/                       # Vitest integration tests
│   ├── reports/                     # Generated report files
│   └── package.json
│
├── event-registration-frontend/     # React SPA
│   ├── src/
│   │   ├── api/                     # Axios client + endpoints
│   │   ├── components/              # Reusable UI kit
│   │   │   ├── ui/                  # Button, Card, Modal, Badge...
│   │   │   └── layout/              # AppLayout, Header, Sidebar
│   │   ├── contexts/                # Auth context
│   │   ├── hooks/                   # React Query hooks
│   │   ├── pages/                   # Route pages
│   │   │   ├── public/             # Landing, EventDetail, Login, Register
│   │   │   ├── user/               # Dashboard, Profile, Notifications
│   │   │   ├── organizer/          # MyEvents, Create/EditEvent, Analytics
│   │   │   └── admin/              # SystemAnalytics, Users, Templates
│   │   ├── routes/                  # React Router config
│   │   ├── schemas/                 # Zod + React Hook Form schemas
│   │   ├── types/                   # Shared TypeScript types
│   │   └── utils/                   # Helpers (formatDate, cn)
│   ├── dist/                        # Production build
│   └── package.json
│
├── docs/
│   ├── specs/                       # 14 specification documents
│   ├── architecture.md              # System architecture
│   ├── PRD_ERS.md                   # Product requirements
│   ├── role-promotion.md            # Role promotion (Arabic)
│   ├── role-promotion-frontend.md   # Frontend role page (Arabic)
│   └── frontend-design.md           # Design decisions
│
├── design-system/eventhub/          # Design tokens & components
├── README.md                        # This file
├── README.ar.md                     # Arabic version
└── .gitignore
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- **PostgreSQL** ≥ 14 (or Docker)
- **Redis** (optional — falls back to in-memory queue)

### Installation

```bash
# 1. Clone the repository
git clone <repo-url>
cd EventHub

# 2. Install backend dependencies
cd backend
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# 4. Start PostgreSQL (Docker)
docker run -d --name pg-ers \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ers \
  -p 5432:5432 \
  pgvector/pgvector:pg16

# 5. Run migrations & seed
npm run db:migrate
npm run db:seed

# 6. Install frontend dependencies
cd ../event-registration-frontend
npm install
```

---

## Configuration

### Backend (`backend/.env`)

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/ers` |
| `REDIS_URL` | Redis connection (optional) | — |
| `JWT_SECRET` | Access token signing secret (min 32 chars) | — |
| `JWT_REFRESH_SECRET` | Refresh token signing secret (min 32 chars) | — |
| `JWT_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `SMTP_HOST` | SMTP server host | — |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP username | — |
| `SMTP_PASS` | SMTP password / API key | — |
| `EMAIL_FROM` | From address for outgoing emails | — |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |

### Frontend (`event-registration-frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g., `http://localhost:3000/api/v1`) |

---

## Database

The schema has 6 models:

```
User ──┬── Event        (one-to-many, organizerId)
       ├── Registration  (one-to-many, userId)
       ├── EmailNotification (one-to-many, userId)
       └── AnalyticsReport   (one-to-many, generatedById)

Event ──┬── Registration (one-to-many, eventId)
        ├── EmailNotification (one-to-many, eventId)
        └── AnalyticsReport   (one-to-many, eventId)

Registration: unique(userId + eventId)
```

**Default admin seed:** `admin@example.com` / `Admin123!`

---

## Running the App

### Development

```bash
# Terminal 1: Backend
cd backend
npm run dev
# → http://localhost:3000

# Terminal 2: Frontend
cd event-registration-frontend
npm run dev
# → http://localhost:5173
```

### Production

```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd event-registration-frontend
npm run build
npm run preview
```

---

## Testing

68 integration tests across 7 test files, all passing.

```bash
cd backend
npm test              # Run all tests once
npm run test:watch    # Watch mode
```

**Test coverage by feature:**

| Spec | File | Tests |
|---|---|---|
| Auth | `auth.test.ts` | 10 |
| Events | `events.test.ts` | 11 |
| Registration | `registration.test.ts` | 12 |
| Notifications | `notification.test.ts` | 14 |
| Analytics | `analytics.test.ts` | 15 |
| Admin | `admin.test.ts` | 4 |
| Health | `health.test.ts` | 2 |

The test environment (`NODE_ENV=test`) disables rate limiting and uses the in-memory queue.

---

## API Reference

Base URL: `http://localhost:3000/api/v1`

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/auth/register` | Create account | — |
| `POST` | `/auth/login` | Login | — |
| `POST` | `/auth/refresh` | Refresh tokens | — |
| `GET` | `/users/me` | Current user profile | Required |
| `PATCH` | `/users/me` | Update profile | Required |

### Events

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/events` | List events (public) | Optional |
| `GET` | `/events/:id` | Event details | Optional |
| `POST` | `/events` | Create event | ORGANIZER/ADMIN |
| `PATCH` | `/events/:id` | Update event | Owner/ADMIN |
| `DELETE` | `/events/:id` | Delete event | Owner/ADMIN |
| `GET` | `/events/:id/registrations` | Event registrations | Owner/ADMIN |

### Registration

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/events/:id/register` | Register for event | Required |
| `GET` | `/registrations` | My registrations | Required |
| `GET` | `/registrations/:id` | Registration details | Required |
| `POST` | `/registrations/:id/cancel` | Cancel registration | Required |

### Notifications

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/notifications` | My notifications | Required |
| `GET` | `/notifications/:id` | Notification details | Required |

### Analytics

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/analytics/events/:id/dashboard` | Event dashboard | Owner/ADMIN |
| `GET` | `/analytics/events/:id/trends` | Registration trends | Owner/ADMIN |
| `POST` | `/analytics/events/:id/export` | Queue report export | Owner/ADMIN |
| `GET` | `/analytics/reports/:id/download` | Download report | Owner/ADMIN |
| `GET` | `/analytics/admin/system` | System-wide stats | ADMIN |

### Admin

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/admin/email-templates` | Create email template | ADMIN |
| `GET` | `/admin/email-templates` | List templates | ADMIN |
| `GET` | `/admin/email-templates/:id` | Get template | ADMIN |
| `PATCH` | `/admin/email-templates/:id` | Update template | ADMIN |
| `DELETE` | `/admin/email-templates/:id` | Delete template | ADMIN |
| `PATCH` | `/admin/users/:id/role` | Change user role | ADMIN |
| `GET` | `/admin/users` | List all users | ADMIN |

### Health

| Method | Endpoint |
|---|---|
| `GET` | `/health` |
| `GET` | `/api/v1/ping` |

---

## Frontend Pages

| Route | Page | Access |
|---|---|---|
| `/` | Landing (upcoming events grid) | Public |
| `/events/:id` | Event detail + register | Public (register requires auth) |
| `/login` | Login form | Public |
| `/register` | Registration form | Public |
| `/dashboard` | User dashboard (registrations) | Authenticated |
| `/profile` | Profile management | Authenticated |
| `/notifications` | Notification inbox | Authenticated |
| `/organizer/events` | My events list | ORGANIZER / ADMIN |
| `/organizer/events/new` | Create event | ORGANIZER / ADMIN |
| `/organizer/events/:id/edit` | Edit event | Owner / ADMIN |
| `/organizer/events/:id/analytics` | Event analytics | Owner / ADMIN |
| `/organizer/events/:id/registrations` | Event attendees | Owner / ADMIN |
| `/admin/users` | User management | ADMIN |
| `/admin/email-templates` | Email template management | ADMIN |
| `/admin/system` | System analytics | ADMIN |

---

## Roles & Permissions

| Role | Abilities |
|---|---|
| **ATTENDEE** | View events, register/cancel, view own dashboard & notifications |
| **ORGANIZER** | All ATTENDEE abilities + create/manage own events, view event analytics & registrations |
| **ADMIN** | All ORGANIZER abilities + manage any event, manage all users (promote/demote), manage email templates, view system analytics |

Role promotion is ADMIN-only via `PATCH /api/v1/admin/users/:id/role`. An admin cannot change their own role.

---

## Scripts Reference

### Backend

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with hot-reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Start production server |
| `npm test` | Run all tests |
| `npm run test:watch` | Watch mode tests |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:deploy` | Deploy migrations (prod) |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:seed` | Seed admin user |
| `npm run db:studio` | Open Prisma Studio |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | TypeScript check + production build |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint check |
| `npm run typecheck` | TypeScript type check |

---

## Key Design Decisions

- **In-memory queue fallback:** Bull queue falls back to an in-memory processor when Redis is unavailable, enabling development and testing without external dependencies.
- **Rate limiting bypass in tests:** `NODE_ENV=test` disables rate limiting to avoid test flakiness.
- **Cache-direct updates:** Registration and cancellation mutations update React Query cache immediately so the UI responds without waiting for server refetch.
- **`eventId` in response:** The `listUserRegistrations` endpoint explicitly includes `eventId` to enable frontend matching by event.
- **Self-prevention on role change:** Admins cannot change their own role to prevent accidental lockout.

---

## Documentation

Additional documentation is available in the [`docs/`](./docs/) directory:

- [`docs/architecture.md`](./docs/architecture.md) — System architecture overview
- [`docs/PRD_ERS.md`](./docs/PRD_ERS.md) — Product requirements document
- [`docs/frontend-design.md`](./docs/frontend-design.md) — Frontend design decisions
- [`docs/role-promotion.md`](./docs/role-promotion.md) — Role promotion system (Arabic)
- [`docs/role-promotion-frontend.md`](./docs/role-promotion-frontend.md) — Frontend role pages (Arabic)
- [`docs/specs/`](./docs/specs/) — 14 specification documents
- [`design-system/eventhub/MASTER.md`](./design-system/eventhub/MASTER.md) — Design system

---

## License

ISC
