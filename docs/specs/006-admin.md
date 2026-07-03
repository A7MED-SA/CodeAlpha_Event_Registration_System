# Spec 006 — Admin Features

**Phase:** 5 (Admin, Polish & Deployment)
**Estimated:** 2 days
**Dependencies:** Spec 001, Spec 002, Spec 004

---

## Objective

Implement admin-only features: email template management and system-wide analytics overview. Provide the administrative layer for platform management.

---

## API Endpoints

### POST /api/v1/admin/email-templates

**Auth:** ADMIN

**Request Body:**
```json
{
  "name": "registration_confirmation",
  "subject": "Registration Confirmed: {{event_title}}",
  "body": "Hello {{user_name}},\n\nYour registration for {{event_title}} is confirmed.",
  "variables": ["user_name", "event_title"]
}
```

**Validation (Zod):**
- name: min 3, max 100, unique
- subject: min 1, max 255
- body: min 1, max 10000
- variables: array of strings

**Response 201:** Created template object

**Logic:**
1. authenticate + authorize(ADMIN)
2. Validate body with Zod
3. Upsert by name (create or update)
4. Return template

---

### GET /api/v1/admin/email-templates

**Auth:** ADMIN

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "registration_confirmation",
      "subject": "Registration Confirmed: {{event_title}}",
      "variables": ["user_name", "event_title"],
      "updatedAt": "..."
    }
  ]
}
```

**Logic:**
1. authenticate + authorize(ADMIN)
2. Query all templates
3. Return list

---

### GET /api/v1/admin/email-templates/:id

**Auth:** ADMIN

**Response 200:** Full template object including body

---

### PATCH /api/v1/admin/email-templates/:id

**Auth:** ADMIN

**Request Body (partial):**
```json
{
  "subject": "Updated: {{event_title}}",
  "body": "Updated body content..."
}
```

**Response 200:** Updated template

---

### DELETE /api/v1/admin/email-templates/:id

**Auth:** ADMIN

**Response 204:** No content

---

### GET /api/v1/analytics/admin/system

**Auth:** ADMIN

**Response 200:**
```json
{
  "total_users": 1250,
  "total_events": 85,
  "total_registrations": 15200,
  "email_delivery_rate": 99.2,
  "registrations_trend": [
    { "month": "2026-01", "count": 1200 },
    { "month": "2026-02", "count": 1500 }
  ],
  "email_stats": {
    "total_sent": 15000,
    "total_failed": 120,
    "delivery_rate": 99.2
  },
  "top_events": [
    { "title": "Tech Conference", "registrations": 450, "capacity": 500 }
  ],
  "last_updated": "2026-07-03T14:00:00Z"
}
```

**Implementation:** See analytics spec (005) for full details — this endpoint is shared between the two specs.

---

## Admin Role Seed

```typescript
// prisma/seed.ts
async function seedAdmin() {
  const adminEmail = 'admin@example.com';
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existing) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword('Admin123!'),
        name: 'System Admin',
        role: 'ADMIN',
      },
    });
  }
}
```

---

## Seed File

### `prisma/seed.ts`

Responsibilities:
1. Create default ADMIN user (`admin@example.com`)
2. Seed 4 default email templates (registration_confirmation, cancellation_notice, event_update, event_reminder)
3. Optionally seed sample events + registrations for development

```json
// package.json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

---

## Rate Limiting Configuration

| Endpoint Group | Limit | Window |
|----------------|-------|--------|
| Auth (login, register) | 20 req | 15 min |
| General API | 100 req | 15 min |
| Analytics | 60 req | 15 min |
| Report export | 10 req | 15 min |

**`middleware/rateLimiter.ts`** — Uses `express-rate-limit` with configurable limits per route group.

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/routes/admin.routes.ts` | Admin route definitions |
| `src/middleware/rateLimiter.ts` | Rate limiting middleware |
| `prisma/seed.ts` | Database seed file |

Routes, controllers, services, repositories for email templates are shared with Spec 004.

---

## Acceptance Criteria

- [ ] ADMIN can create email templates
- [ ] ADMIN can list all email templates
- [ ] ADMIN can update email templates
- [ ] ADMIN can delete email templates
- [ ] Non-ADMIN gets 403 on admin endpoints
- [ ] Admin seed creates default user + templates
- [ ] Rate limiting blocks excessive requests
- [ ] System-wide analytics returns correct aggregates
- [ ] All integration tests pass
