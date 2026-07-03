# Event Registration System — Architecture Document

**Stack:** Express.js · Zod · Prisma · PostgreSQL  
**Version:** 1.0  
**Date:** July 3, 2026

---

## 1. System Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│                    Client Applications                    │
│           (Mobile App, Web App, API Clients)              │
└────────────────────────┬─────────────────────────────────┘
                         │ HTTPS / REST
                         ▼
┌──────────────────────────────────────────────────────────┐
│                      Express.js App                       │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│  │  Routes   │→│Middleware│→│Controllers│               │
│  └──────────┘  └──────────┘  └─────┬────┘               │
│                                     │                    │
│  ┌──────────────────────────────────▼──────────────────┐ │
│  │                    Services                         │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐            │ │
│  │  │   Auth   │ │  Event   │ │Registr.  │  ...       │ │
│  │  │ Service  │ │ Service  │ │ Service  │            │ │
│  │  └──────────┘ └──────────┘ └──────────┘            │ │
│  └─────────────────────────────────────────────────────┘ │
│                          │                               │
│  ┌─────────────────────────▼─────────────────────────┐   │
│  │                   Prisma ORM                       │   │
│  │         (Migrations · Queries · Relations)         │   │
│  └─────────────────────────┬─────────────────────────┘   │
└────────────────────────────┼─────────────────────────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
     ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
     │  PostgreSQL   │ │    Redis     │ │  File Store  │
     │  (Primary DB) │ │  (Queue +    │ │  (Reports,   │
     │               │ │   Cache)     │ │   Exports)   │
     └──────────────┘ └──────┬───────┘ └──────────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Bull Queue      │
                    │  (Email Workers) │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Email Provider  │
                    │ (SendGrid/SMTP)  │
                    └──────────────────┘
```

---

## 2. Layered Architecture

The application follows a strict layered structure to maintain separation of concerns.

### 2.1 Layer Diagram

```
┌─────────────────────────────────────────────┐
│                Routes Layer                  │
│  (HTTP routing, mount handlers)             │
├─────────────────────────────────────────────┤
│            Validation Layer (Zod)            │
│  (Request schemas, output schemas)          │
├─────────────────────────────────────────────┤
│             Middleware Layer                 │
│  (Auth guard, rate-limit, error handler)    │
├─────────────────────────────────────────────┤
│              Controller Layer                │
│  (Parse request, delegate to service)       │
├─────────────────────────────────────────────┤
│               Service Layer                  │
│  (Business logic, orchestration)            │
├─────────────────────────────────────────────┤
│              Repository Layer                │
│  (Prisma queries, data access)              │
├─────────────────────────────────────────────┤
│               Database Layer                 │
│  (PostgreSQL via Prisma)                    │
└─────────────────────────────────────────────┘
```

### 2.2 Layer Responsibilities

| Layer | Responsibility |
|---|---|
| **Routes** | Define HTTP method + path pairs; wire middleware and controller handlers |
| **Validation** | Zod schemas for request body/query/params; auto-generate TypeScript types |
| **Middleware** | `authenticate` (JWT verify), `authorize` (role check), `validate` (Zod), `errorHandler`, rate limiter |
| **Controller** | Extract data from `req`, call service, format response via `res` |
| **Service** | Business logic, coordinate multiple repositories, emit events |
| **Repository** | Direct Prisma queries; no business logic; return plain objects |
| **Database** | PostgreSQL managed through Prisma migrations |

---

## 3. Project Structure

```
src/
├── index.ts                    # App entry point
├── app.ts                      # Express app setup
├── config/
│   ├── env.ts                  # Zod-validated env variables
│   ├── database.ts             # Prisma client singleton
│   └── queue.ts                # Bull queue initialization
├── routes/
│   ├── index.ts                # Route aggregator
│   ├── auth.routes.ts
│   ├── user.routes.ts
│   ├── event.routes.ts
│   ├── registration.routes.ts
│   ├── notification.routes.ts
│   └── analytics.routes.ts
├── middleware/
│   ├── authenticate.ts         # JWT verification
│   ├── authorize.ts            # Role-based access
│   ├── validate.ts             # Zod validation wrapper
│   ├── rateLimiter.ts
│   └── errorHandler.ts
├── controllers/
│   ├── auth.controller.ts
│   ├── user.controller.ts
│   ├── event.controller.ts
│   ├── registration.controller.ts
│   ├── notification.controller.ts
│   └── analytics.controller.ts
├── services/
│   ├── auth.service.ts
│   ├── user.service.ts
│   ├── event.service.ts
│   ├── registration.service.ts
│   ├── email.service.ts
│   ├── notification.service.ts
│   └── analytics.service.ts
├── repositories/
│   ├── user.repository.ts
│   ├── event.repository.ts
│   ├── registration.repository.ts
│   ├── notification.repository.ts
│   └── analytics.repository.ts
├── schemas/                    # Zod schemas
│   ├── auth.schema.ts
│   ├── user.schema.ts
│   ├── event.schema.ts
│   ├── registration.schema.ts
│   └── analytics.schema.ts
├── types/                      # Inferred Zod types
│   └── index.ts
├── jobs/                       # Bull queue processors
│   ├── email.worker.ts
│   └── report.worker.ts
├── utils/
│   ├── jwt.ts
│   ├── password.ts
│   └── pdf.ts
└── prisma/
    └── schema.prisma
```

---

## 4. Data Flow Patterns

### 4.1 Request Lifecycle

```
HTTP Request
    │
    ▼
Rate Limiter ────► Error if exceeded
    │
    ▼
Authenticate ────► Attach `req.user` or 401
    │
    ▼
Authorize ───────► Check role or 403
    │
    ▼
Validate (Zod) ──► Parse + validate body/query/params
    │
    ▼
Controller ──────► Extract data, call service
    │
    ▼
Service ─────────► Business logic, call repositories
    │
    ▼
Repository ──────► Prisma query
    │
    ▼
Prisma ──────────► PostgreSQL
    │
    ▼
Response ◄──────── JSON response
```

### 4.2 Async Email Flow

```
Registration Service
    │
    ▼
emailService.sendRegistrationConfirmation(user, event)
    │
    ▼
Bull Queue ──────► { name: 'send-email', data: { ... } }
    │
    ▼
Email Worker ────► Send via SendGrid/Nodemailer
    │
    ▼
Notification Repository ──► Save status (queued → sent/failed)
```

### 4.3 Analytics Flow

```
GET /analytics/events/:id/dashboard
    │
    ▼
Analytics Service
    │
    ├── Check Redis cache ────► Hit  → return cached
    │                              Miss → continue
    │
    ├── Analytics Repository ──► Prisma aggregation queries
    │
    ├── Cache result in Redis (TTL: 5 min)
    │
    └── Return formatted response
```

---

## 5. Prisma Schema Design

### 5.1 Data Models

```prisma
model User {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String
  name          String
  role          Role     @default(ATTENDEE)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  events          Event[]
  registrations   Registration[]
  notifications   EmailNotification[]
  reports         AnalyticsReport[]
}

enum Role {
  ATTENDEE
  ORGANIZER
  ADMIN
}

model Event {
  id            String   @id @default(uuid())
  title         String
  description   String?
  date          DateTime
  location      String
  capacity      Int
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  organizerId   String
  organizer     User              @relation(fields: [organizerId], references: [id])
  registrations Registration[]
  notifications EmailNotification[]
  reports       AnalyticsReport[]
}

model Registration {
  id        String               @id @default(uuid())
  status    RegistrationStatus   @default(CONFIRMED)
  createdAt DateTime             @default(now())
  updatedAt DateTime             @updatedAt

  userId  String
  eventId String
  user    User  @relation(fields: [userId], references: [id])
  event   Event @relation(fields: [eventId], references: [id])

  @@unique([userId, eventId])
}

enum RegistrationStatus {
  CONFIRMED
  CANCELLED
}

model EmailNotification {
  id        String   @id @default(uuid())
  subject   String
  body      String
  status    NotificationStatus @default(QUEUED)
  sentAt    DateTime?
  createdAt DateTime @default(now())

  userId  String
  eventId String?
  user    User   @relation(fields: [userId], references: [id])
  event   Event? @relation(fields: [eventId], references: [id])
}

enum NotificationStatus {
  QUEUED
  SENT
  FAILED
}

model EmailTemplate {
  id        String   @id @default(uuid())
  name      String   @unique
  subject   String
  body      String
  variables String[] // ["user_name", "event_title", ...]
  updatedAt DateTime @updatedAt
  createdAt DateTime @default(now())
}

model AnalyticsReport {
  id          String   @id @default(uuid())
  reportType  String   // "attendee_list" | "summary"
  format      String   // "csv" | "pdf"
  dataSnapshot Json    @default("{}")
  fileUrl     String?
  generatedAt DateTime @default(now())

  eventId       String
  generatedById String
  event         Event @relation(fields: [eventId], references: [id])
  generatedBy   User  @relation(fields: [generatedById], references: [id])
}
```

### 5.2 Indexes

```prisma
model Registration {
  @@index([userId])
  @@index([eventId])
  @@index([status])
}

model EmailNotification {
  @@index([userId])
  @@index([status])
  @@index([createdAt])
}

model AnalyticsReport {
  @@index([eventId])
  @@index([generatedById])
}
```

---

## 6. API Endpoints

### 6.1 Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login, returns JWT |
| POST | `/api/v1/auth/refresh` | Refresh access token |

### 6.2 Users

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/users/me` | Get current profile |
| PATCH | `/api/v1/users/me` | Update profile |

### 6.3 Events

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/events` | Optional | List events (paginated, filterable) |
| GET | `/api/v1/events/:id` | Optional | Get event details |
| POST | `/api/v1/events` | Organizer | Create event |
| PATCH | `/api/v1/events/:id` | Organizer | Update event |
| DELETE | `/api/v1/events/:id` | Organizer | Delete event |
| GET | `/api/v1/events/:id/registrations` | Organizer | List registrations for event |

### 6.4 Registrations

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/events/:id/register` | User | Register for event |
| GET | `/api/v1/registrations` | User | List user's registrations |
| GET | `/api/v1/registrations/:id` | User | Get registration details |
| POST | `/api/v1/registrations/:id/cancel` | User | Cancel registration |

### 6.5 Notifications

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/notifications` | User | Get user's notification history |
| GET | `/api/v1/notifications/:id` | User | Get specific notification |
| POST | `/api/v1/admin/email-templates` | Admin | Create/update email template |
| GET | `/api/v1/admin/email-templates` | Admin | List email templates |

### 6.6 Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/analytics/events/:id/dashboard` | Organizer | Event analytics summary |
| GET | `/api/v1/analytics/events/:id/trends` | Organizer | Registration trends |
| POST | `/api/v1/analytics/events/:id/export` | Organizer | Generate report |
| GET | `/api/v1/analytics/reports/:id/download` | Organizer | Download report |
| GET | `/api/v1/analytics/admin/system` | Admin | System-wide metrics |

---

## 7. Validation Strategy (Zod)

Every request is validated through a reusable `validate` middleware powered by Zod schemas.

```typescript
// schemas/event.schema.ts
import { z } from 'zod';

export const createEventSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    description: z.string().optional(),
    date: z.string().datetime(),
    location: z.string().min(1).max(300),
    capacity: z.number().int().positive(),
  }),
});

export const eventParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

// Inferred types
export type CreateEventInput = z.infer<typeof createEventSchema>['body'];
```

### 7.1 Validation Middleware

```typescript
// middleware/validate.ts
import { AnyZodObject, ZodError } from 'zod';

export const validate = (schema: AnyZodObject) =>
  async (req, res, next) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: 'Validation failed',
          errors: error.errors,
        });
      }
      next(error);
    }
  };
```

---

## 8. Authentication & Authorization

### 8.1 JWT Strategy

- **Access Token:** Short-lived (15 min), signed with HS256
- **Refresh Token:** Long-lived (7 days), stored in DB for revocation
- **Payload:** `{ userId, role }`

### 8.2 Middleware Chain

```typescript
// POST /api/v1/events  (requires ORGANIZER role)
routes.post(
  '/events',
  authenticate,         // 1. Verify JWT, attach req.user
  authorize('ORGANIZER', 'ADMIN'),  // 2. Check role
  validate(createEventSchema),      // 3. Validate body
  eventController.create            // 4. Handle
);
```

---

## 9. Async Jobs (Bull + Redis)

### 9.1 Queue Configuration

| Queue | Purpose | Concurrency | Retry |
|-------|---------|-------------|-------|
| `email` | Send transactional emails | 5 workers | 3 attempts, exponential backoff |
| `report` | Generate CSV/PDF reports | 2 workers | 2 attempts |

### 9.2 Email Job Flow

```typescript
// services/email.service.ts
import { queue } from '../config/queue';

export class EmailService {
  async sendRegistrationConfirmation(user: User, event: Event) {
    await queue.add('send-email', {
      type: 'REGISTRATION_CONFIRMATION',
      to: user.email,
      data: { userName: user.name, eventTitle: event.title, ... },
    });
  }
}

// jobs/email.worker.ts
queue.process('send-email', async (job) => {
  const { to, subject, body } = await renderTemplate(job.data);
  const result = await emailProvider.send({ to, subject, body });

  await prisma.emailNotification.create({
    data: {
      userId: job.data.userId,
      eventId: job.data.eventId,
      subject,
      body,
      status: result.success ? 'SENT' : 'FAILED',
    },
  });
});
```

---

## 10. Error Handling

### 10.1 Custom Error Classes

```typescript
class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string
  ) {
    super(message);
  }
}

class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`, 'NOT_FOUND');
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(401, message, 'UNAUTHORIZED');
  }
}
```

### 10.2 Global Error Handler

```typescript
// middleware/errorHandler.ts
export const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
};
```

---

## 11. Environment Configuration

```env
# .env
DATABASE_URL="postgresql://user:pass@localhost:5432/ers"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret"
JWT_REFRESH_SECRET="your-refresh-secret"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

SMTP_HOST="smtp.sendgrid.net"
SMTP_PORT=587
SMTP_USER="apikey"
SMTP_PASS="your-sendgrid-api-key"
EMAIL_FROM="noreply@example.com"

PORT=3000
NODE_ENV="development"
```

### 11.1 Zod-Validated Config

```typescript
// config/env.ts
export const env = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  // ...
}).parse(process.env);
```

---

## 12. Caching Strategy

| Data | Cache Key | TTL | Invalidation |
|------|-----------|-----|--------------|
| Event analytics dashboard | `analytics:dashboard:{eventId}` | 5 min | On new registration |
| Registration trends | `analytics:trends:{eventId}` | 10 min | On new registration |
| Event details | `event:{id}` | 1 min | On event update |
| System stats | `analytics:system` | 15 min | Manual |

---

## 13. Security Considerations

| Concern | Mitigation |
|---------|------------|
| Password storage | bcrypt with 12 salt rounds |
| JWT signing | HS256, secret ≥ 32 chars |
| Rate limiting | `express-rate-limit` — 100 req/min per IP, 20 req/min on auth |
| Input validation | Zod rejects malformed/extra fields |
| SQL injection | Prisma parameterized queries (immune by design) |
| XSS (email templates) | Sanitize dynamic variables, strip HTML tags in plain-text mode |
| Email injection | Validate all email fields, reject newlines in headers |
| CORS | Allowlist specific origins in production |
| Helmet | Standard security headers via `helmet` middleware |

---

## 14. Testing Strategy

| Layer | Tool | Focus |
|-------|------|-------|
| Unit | Vitest / Jest | Services, validation schemas, utils |
| Integration | Supertest + Vitest | Controllers + middleware, full request cycle |
| E2E | Supertest | API flows (register → login → create event → register → cancel) |
| Worker | Bull test utilities | Email job processing, retry logic |

### 14.1 Test Directory Structure

```
tests/
├── unit/
│   ├── services/
│   ├── schemas/
│   └── utils/
├── integration/
│   ├── auth.test.ts
│   ├── events.test.ts
│   ├── registrations.test.ts
│   └── notifications.test.ts
└── helpers/
    ├── setup.ts
    └── factories.ts
```

---

## 15. Key Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| **Layered architecture** (not MVC) | Clear separation: Routes → Controllers → Services → Repositories. Controllers handle HTTP, services handle logic, repositories handle data. Testable in isolation. |
| **Prisma over raw SQL / Knex** | Type-safe queries, auto-generated types, declarative schema, built-in migrations. Fits Node.js + TypeScript ecosystem. |
| **Zod for validation** | TypeScript-first, composable schemas, auto-inferred types. Replaces Joi/Yup with better DX and type safety. |
| **Bull for async jobs** | Mature, Redis-backed, supports scheduling, retries, concurrency control. Natural fit for email queue and report generation. |
| **UUID primary keys** | Avoids sequential ID enumeration, safer for public-facing APIs. |
| **JWT for auth** | Stateless, scalable, standard in REST APIs. Refresh token pattern for security. |
| **Services emit events** | Services call other services through explicit methods, not coupled events. Keeps flow explicit and debuggable. |

---

## 16. Deployment Architecture

```
                     ┌──────────────┐
                     │   Load       │
                     │   Balancer   │
                     └──────┬───────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │ Express  │ │ Express  │ │ Express  │  (horizontal scaling)
        │ Instance │ │ Instance │ │ Instance │
        └────┬─────┘ └────┬─────┘ └────┬─────┘
             │            │            │
             └────────────┼────────────┘
                          │
              ┌───────────┴───────────┐
              │                       │
        ┌─────▼─────┐          ┌──────▼──────┐
        │ PostgreSQL │          │    Redis    │
        │  (Primary) │          │  (Cache +   │
        │  + Replica │          │   Queue)    │
        └───────────┘          └─────────────┘
```

---

## 17. Prisma Migration Workflow

```bash
# Create migration after modifying schema
npx prisma migrate dev --name add_email_templates

# Apply to production
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# Seed database
npx prisma db seed
```
