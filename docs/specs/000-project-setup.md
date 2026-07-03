# Spec 000 — Project Setup & Configuration

**Phase:** 1 (Foundation)
**Estimated:** 2 days
**Dependencies:** None

---

## Objective

Initialize the Express.js project with TypeScript, configure Prisma + PostgreSQL, set up the layered project structure, and establish configuration, error handling, and middleware foundations.

---

## Tasks

### 1. Initialize Project

```bash
mkdir event-registration-system && cd $_
npm init -y
npm install express cors helmet morgan
npm install -D typescript @types/node @types/express @types/cors tsx
npx tsc --init
```

**tsconfig.json** — target ES2022, module NodeNext, strict mode, outDir dist.

**package.json scripts:**

```json
{
  "dev": "tsx watch src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js",
  "test": "vitest run",
  "db:migrate": "prisma migrate dev",
  "db:seed": "prisma db seed"
}
```

---

### 2. Install Dependencies

```bash
# Core
npm install zod prisma @prisma/client
npm install -D prisma

# Auth
npm install bcrypt jsonwebtoken
npm install -D @types/bcrypt @types/jsonwebtoken

# Queue
npm install bull ioredis
npm install -D @types/bull

# Email
npm install nodemailer
npm install -D @types/nodemailer

# Utils
npm install uuid
npm install -D @types/uuid

# Testing
npm install -D vitest supertest @types/supertest
```

---

### 3. Create Project Structure

```
src/
├── index.ts
├── app.ts
├── config/
│   ├── env.ts
│   ├── database.ts
│   └── queue.ts
├── routes/
│   └── index.ts
├── middleware/
│   ├── authenticate.ts
│   ├── authorize.ts
│   ├── validate.ts
│   ├── rateLimiter.ts
│   └── errorHandler.ts
├── controllers/
├── services/
├── repositories/
├── schemas/
├── types/
│   └── index.ts
├── jobs/
│   ├── email.worker.ts
│   └── report.worker.ts
└── utils/
    ├── jwt.ts
    └── password.ts
tests/
└── helpers/
    ├── setup.ts
    └── factories.ts
prisma/
└── schema.prisma
```

---

### 4. Environment Configuration

**`config/env.ts`** — Zod schema that validates `process.env` at startup:

| Variable | Type | Default | Required |
|----------|------|---------|----------|
| PORT | number | 3000 | No |
| NODE_ENV | enum | development | No |
| DATABASE_URL | string | — | Yes |
| REDIS_URL | string | — | Yes |
| JWT_SECRET | string (min 32) | — | Yes |
| JWT_REFRESH_SECRET | string | — | Yes |
| JWT_EXPIRES_IN | string | 15m | No |
| JWT_REFRESH_EXPIRES_IN | string | 7d | No |
| SMTP_HOST | string | — | Yes |
| SMTP_PORT | number | 587 | No |
| SMTP_USER | string | — | Yes |
| SMTP_PASS | string | — | Yes |
| EMAIL_FROM | string | — | Yes |

---

### 5. App Scaffolding

**`app.ts`** — Express app with middleware chain:

```
helmet → cors → morgan → json parser → routes → errorHandler
```

**`index.ts`** — Import app, connect Prisma + Redis, listen on PORT.

---

### 6. Error Handling Infrastructure

**`utils/errors.ts`** — Custom error classes:

| Class | Status Code | Code |
|-------|-------------|------|
| `AppError` | — | — |
| `NotFoundError` | 404 | NOT_FOUND |
| `UnauthorizedError` | 401 | UNAUTHORIZED |
| `ForbiddenError` | 403 | FORBIDDEN |
| `ConflictError` | 409 | CONFLICT |
| `ValidationError` | 400 | VALIDATION_ERROR |

**`middleware/errorHandler.ts`** — Global handler: catches `AppError` → structured JSON response. Logs unknown errors to console.

---

### 7. Database & Queue Setup

**`config/database.ts`** — Prisma client singleton.

**`config/queue.ts`** — Bull queue initialization with Redis connection.

**`prisma/schema.prisma`** — Full schema (see architecture.md §5). Apply with:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

---

### 8. Test Setup

**`tests/helpers/setup.ts`** — Vitest setup file:
- Start in-memory test server with supertest agent
- Clean database between tests using Prisma truncate
- Mock Redis/Bull for unit tests

**`tests/helpers/factories.ts`** — Factory functions for User, Event, Registration.

---

### 9. Deliverables

- [ ] Running Express server on `http://localhost:3000`
- [ ] Prisma migration applied to PostgreSQL
- [ ] Redis connection established
- [ ] GET /health returns 200
- [ ] Error handler returns structured JSON errors
- [ ] All tests passing
