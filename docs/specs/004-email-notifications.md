# Spec 004 — Email Notification System

**Phase:** 3 (Email Notification System)
**Estimated:** 3 days
**Dependencies:** Spec 001, Spec 003

---

## Objective

Implement automated email notifications triggered by registration, cancellation, event updates, and reminders. Includes email template management, delivery tracking, and notification history.

---

## Prisma Models

```prisma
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

  @@index([userId])
  @@index([status])
  @@index([createdAt])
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
  variables String[]
  updatedAt DateTime @updatedAt
  createdAt DateTime @default(now())
}
```

---

## Email Trigger Matrix

| Trigger | Template Name | Timing | Queue |
|---------|---------------|--------|-------|
| Registration confirmed | `registration_confirmation` | Immediate after POST /register | `email` |
| Registration cancelled | `cancellation_notice` | Immediate after POST /cancel | `email` |
| Event updated | `event_update` | Immediate after PATCH /events/:id | `email` |
| Event reminder | `event_reminder` | 24 hours before event start | `email` (scheduled via Bull delay) |

---

## API Endpoints

### GET /api/v1/notifications

**Auth:** Required (user sees own notifications)

**Query Parameters:** page, limit, status

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "subject": "Registration Confirmed: Tech Conference 2026",
      "status": "SENT",
      "sentAt": "2026-07-03T14:00:00Z",
      "event": { "title": "Tech Conference 2026" },
      "createdAt": "..."
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 10 }
}
```

**Logic:**
1. authenticate middleware
2. Query EmailNotification where `userId = req.user.userId`
3. Include event title
4. Paginated, ordered by createdAt desc

---

### GET /api/v1/notifications/:id

**Auth:** Required (owner or ADMIN)

**Response 200:**
```json
{
  "id": "uuid",
  "subject": "...",
  "body": "...",
  "status": "SENT",
  "sentAt": "...",
  "createdAt": "..."
}
```

**Logic:**
1. authenticate middleware
2. Find notification → 404 if not found
3. Verify ownership → 403 if not owner and not ADMIN
4. Return full notification with body

---

### POST /api/v1/admin/email-templates

**Auth:** ADMIN

**Request Body:**
```json
{
  "name": "registration_confirmation",
  "subject": "Registration Confirmed: {{event_title}}",
  "body": "Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} at {{event_location}} is confirmed.\n\nRegistration ID: {{registration_id}}\n\nCancel: {{cancel_link}}",
  "variables": ["user_name", "event_title", "event_date", "event_location", "registration_id", "cancel_link"]
}
```

**Response 201:** Created template

---

### GET /api/v1/admin/email-templates

**Auth:** ADMIN

**Response 200:** Array of templates

---

## Bull Queue — Email Worker

### `jobs/email.worker.ts`

```typescript
interface EmailJobData {
  type: 'REGISTRATION_CONFIRMATION' | 'CANCELLATION' | 'EVENT_UPDATE' | 'EVENT_REMINDER';
  userId: string;
  eventId?: string;
  data: Record<string, string>;
}
```

**Worker Logic:**
1. Fetch template by type from EmailTemplate table (or fallback to defaults)
2. Replace dynamic variables in subject + body
3. Send via Nodemailer (SendGrid SMTP)
4. Create EmailNotification record with status SENT or FAILED
3 retries with exponential backoff on failure

### `services/email.service.ts`

```typescript
class EmailService {
  async sendRegistrationConfirmation(user, event, registration) { ... }
  async sendCancellationNotice(user, event, registration) { ... }
  async sendEventUpdate(user, event) { ... }
  async scheduleEventReminder(event) { ... }  // Bull delayed job
}
```

---

## Email Variables

| Variable | Source | Example |
|----------|--------|---------|
| `{{user_name}}` | user.name | John Doe |
| `{{event_title}}` | event.title | Tech Conference 2026 |
| `{{event_date}}` | event.date formatted | Aug 15, 2026 at 9:00 AM |
| `{{event_location}}` | event.location | Convention Center, NY |
| `{{registration_id}}` | registration.id | REG-123456 |
| `{{cancel_link}}` | constructed URL | https://.../cancel/123 |

---

## Integration Hooks

These service calls are added to existing flows:

| Location | Hook | Called When |
|----------|------|-------------|
| `registration.service.ts` — register | `emailService.sendRegistrationConfirmation(...)` | After registration created |
| `registration.service.ts` — cancel | `emailService.sendCancellationNotice(...)` | After status set to CANCELLED |
| `event.service.ts` — update | `emailService.sendEventUpdate(...)` | After event updated (iterate all confirmed registrations) |
| `event.service.ts` — create | `emailService.scheduleEventReminder(...)` | After event created (Bull delayed job with delay = eventDate - 24h - now) |

---

## Default Templates (Seed)

```sql
-- registration_confirmation
Subject: "Registration Confirmed: {{event_title}}"
Body: "Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} at {{event_location}} is confirmed.\n\nRegistration ID: {{registration_id}}\n\nYou can manage your registration here: {{cancel_link}}"

-- cancellation_notice
Subject: "Registration Cancelled: {{event_title}}"
Body: "Hello {{user_name}},\n\nYour registration for {{event_title}} on {{event_date}} has been cancelled.\n\nIf this was a mistake, please register again."

-- event_update
Subject: "Event Updated: {{event_title}}"
Body: "Hello {{user_name}},\n\nThe event {{event_title}} has been updated.\n\nUpdated Date: {{event_date}}\nLocation: {{event_location}}"

-- event_reminder
Subject: "Reminder: {{event_title}} Tomorrow!"
Body: "Hello {{user_name}},\n\nThis is a reminder that {{event_title}} is happening tomorrow at {{event_date}}.\n\nLocation: {{event_location}}"
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/schemas/notification.schema.ts` | Zod schemas |
| `src/services/email.service.ts` | Email orchestration + template rendering |
| `src/services/notification.service.ts` | Notification history logic |
| `src/repositories/notification.repository.ts` | Prisma notification queries |
| `src/controllers/notification.controller.ts` | Notification request handlers |
| `src/routes/notification.routes.ts` | Notification route definitions |
| `src/jobs/email.worker.ts` | Bull queue processor |
| `src/config/queue.ts` | Bull queue initialization |
| `prisma/seed.ts` | Default email templates |

---

## Acceptance Criteria

- [ ] Registration confirmation email sent within 2 seconds (async)
- [ ] Cancellation notice email sent on cancel
- [ ] Event update email sent to all confirmed attendees
- [ ] Reminder email sent 24h before event (scheduled)
- [ ] Failed email retries 3 times
- [ ] Email notification record created with correct status
- [ ] User can view notification history
- [ ] Admin can create/edit email templates
- [ ] Template variables render correctly
- [ ] All integration tests pass
