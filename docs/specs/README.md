# Project Plan — Event Registration System

**Stack:** Express.js · TypeScript · Zod · Prisma · PostgreSQL · Redis · Bull

---

## Spec Index

| # | Spec | Phase | Duration | Dependencies |
|---|------|-------|----------|-------------|
| 000 | [Project Setup & Configuration](./000-project-setup.md) | 1 — Foundation | 2 days | None |
| 001 | [Authentication & User Management](./001-auth.md) | 1 — Foundation | 2 days | 000 |
| 002 | [Event Management](./002-event-management.md) | 2 — Core Features | 2 days | 001 |
| 003 | [Registration Management](./003-registration.md) | 2 — Core Features | 1 day | 001, 002 |
| 004 | [Email Notification System](./004-email-notifications.md) | 3 — Email System | 3 days | 001, 003 |
| 005 | [Analytics & Reporting](./005-analytics.md) | 4 — Analytics | 3 days | 001, 002, 003 |
| 006 | [Admin Features](./006-admin.md) | 5 — Admin, Polish & Deployment | 2 days | 001, 004 |

---

## Timeline

```
Week 1-2  │ Phase 1: Foundation          │ Spec 000, 001
Week 3-4  │ Phase 2: Core Features       │ Spec 002, 003
Week 5    │ Phase 3: Email System        │ Spec 004
Week 6    │ Phase 4: Analytics           │ Spec 005
Week 7-8  │ Phase 5: Admin & Deployment  │ Spec 006
```

**Total:** 8 weeks

---

## Dependency Graph

```
000 (Setup)
 └── 001 (Auth)
      ├── 002 (Events)
      │    └── 003 (Registration)
      │         ├── 004 (Email)
      │         │    └── 006 (Admin)
      │         └── 005 (Analytics)
      └── 006 (Admin)
```

---

## File Creation Order (Per Spec)

### Spec 000 — Setup (no particular order)
- `src/index.ts`, `src/app.ts`
- `src/config/env.ts`, `src/config/database.ts`, `src/config/queue.ts`
- `src/middleware/errorHandler.ts`, `src/middleware/rateLimiter.ts`
- `src/utils/errors.ts`
- `tests/helpers/setup.ts`, `tests/helpers/factories.ts`
- `prisma/schema.prisma`

### Spec 001 — Auth
- `src/schemas/auth.schema.ts`
- `src/utils/jwt.ts`, `src/utils/password.ts`
- `src/middleware/authenticate.ts`, `src/middleware/authorize.ts`
- `src/repositories/user.repository.ts`
- `src/services/auth.service.ts`, `src/services/user.service.ts`
- `src/controllers/auth.controller.ts`, `src/controllers/user.controller.ts`
- `src/routes/auth.routes.ts`, `src/routes/user.routes.ts`
- `src/types/index.ts`

### Spec 002 — Events
- `src/schemas/event.schema.ts`
- `src/repositories/event.repository.ts`
- `src/services/event.service.ts`
- `src/controllers/event.controller.ts`
- `src/routes/event.routes.ts`

### Spec 003 — Registration
- `src/schemas/registration.schema.ts`
- `src/repositories/registration.repository.ts`
- `src/services/registration.service.ts`
- `src/controllers/registration.controller.ts`
- `src/routes/registration.routes.ts`

### Spec 004 — Email
- `src/schemas/notification.schema.ts`
- `src/services/email.service.ts`, `src/services/notification.service.ts`
- `src/repositories/notification.repository.ts`
- `src/controllers/notification.controller.ts`
- `src/routes/notification.routes.ts`
- `src/jobs/email.worker.ts`
- `prisma/seed.ts`

### Spec 005 — Analytics
- `src/schemas/analytics.schema.ts`
- `src/repositories/analytics.repository.ts`
- `src/services/analytics.service.ts`
- `src/controllers/analytics.controller.ts`
- `src/routes/analytics.routes.ts`
- `src/jobs/report.worker.ts`
- `src/utils/pdf.ts`

### Spec 006 — Admin
- `src/routes/admin.routes.ts`
- Update `prisma/seed.ts` (add admin user + templates)

---

## How to Use These Specs

1. Start with **Spec 000** — get the project running first
2. Follow the dependency order in the table above
3. Each spec contains:
   - **Objective** — what you're building
   - **Tasks** — step-by-step implementation
   - **API endpoints** — full request/response format
   - **Zod schemas** — validation rules
   - **Business logic** — service layer pseudocode
   - **Files to create** — checklist
   - **Acceptance criteria** — what to verify
4. Run tests after each spec before moving to the next
5. Use `pnpm dev` during development, `pnpm test` to verify
