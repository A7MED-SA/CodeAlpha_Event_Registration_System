# Spec 003 — Registration Management

**Phase:** 2 (Core Features)
**Estimated:** 1 day
**Dependencies:** Spec 001, Spec 002

---

## Objective

Implement event registration and cancellation. Users can register for events, view their registrations, and cancel. Enforces capacity limits and duplicate prevention.

---

## Prisma Models

```prisma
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
  @@index([userId])
  @@index([eventId])
  @@index([status])
}

enum RegistrationStatus {
  CONFIRMED
  CANCELLED
}
```

---

## API Endpoints

### POST /api/v1/events/:id/register

**Auth:** Required (any authenticated user)

**Response 201:**
```json
{
  "id": "uuid",
  "eventId": "uuid",
  "status": "CONFIRMED",
  "createdAt": "..."
}
```

**Logic:**
1. authenticate middleware
2. Find event by UUID → 404 if not found
3. Count current CONFIRMED registrations for event
4. If count >= event.capacity → 409 `{ code: "EVENT_FULL", message: "Event has reached capacity" }`
5. Check existing registration for this user+event → 409 `{ code: "ALREADY_REGISTERED" }` if CONFIRMED exists
6. Create registration with status CONFIRMED
7. **Trigger async email:** queue `send-email` job for registration confirmation
8. Return created registration
9. **Post-registration:** Invalidate analytics cache for this event

---

### GET /api/v1/registrations

**Auth:** Required (user sees own registrations)

**Query Parameters:** page, limit, status (CONFIRMED/CANCELLED)

**Response 200:**
```json
{
  "data": [{ "id": "...", "event": { "title": "...", "date": "..." }, "status": "CONFIRMED", "createdAt": "..." }],
  "meta": { "page": 1, "limit": 20, "total": 5 }
}
```

**Logic:**
1. authenticate middleware
2. Query registrations where `userId = req.user.userId`
3. Include event details (title, date, location)
4. Paginated response

---

### GET /api/v1/registrations/:id

**Auth:** Required (user or event organizer)

**Response 200:**
```json
{
  "id": "...",
  "status": "CONFIRMED",
  "user": { "id": "...", "name": "...", "email": "..." },
  "event": { "id": "...", "title": "...", "date": "..." },
  "createdAt": "..."
}
```

**Logic:**
1. authenticate middleware
2. Find registration → 404 if not found
3. Allow if `registration.userId === req.user.userId` OR user is event organizer OR ADMIN
4. Return registration with user + event details

---

### POST /api/v1/registrations/:id/cancel

**Auth:** Required (user who owns registration, or ADMIN)

**Response 200:**
```json
{
  "id": "...",
  "status": "CANCELLED",
  "cancelledAt": "..."
}
```

**Logic:**
1. authenticate middleware
2. Find registration → 404 if not found
3. Verify ownership → 403 if not owner and not ADMIN
4. If already CANCELLED → 409 `{ code: "ALREADY_CANCELLED" }`
5. Update status to CANCELLED
6. **Trigger async email:** queue `send-email` job for cancellation notice
7. **Post-cancellation:** Invalidate analytics cache for this event

---

## Schemas

### `schemas/registration.schema.ts`

```typescript
export const registerParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const listRegistrationsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
  }),
});

export const registrationIdParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/schemas/registration.schema.ts` | Zod schemas for registration |
| `src/repositories/registration.repository.ts` | Prisma registration queries |
| `src/services/registration.service.ts` | Registration business logic |
| `src/controllers/registration.controller.ts` | Registration request handlers |
| `src/routes/registration.routes.ts` | Registration route definitions |

---

## Acceptance Criteria

- [ ] Authenticated user can register for an event
- [ ] Duplicate registration returns 409
- [ ] Registration on full event returns 409
- [ ] Registration on non-existent event returns 404
- [ ] User can list their own registrations (paginated)
- [ ] User can view single registration details
- [ ] User can cancel their own registration
- [ ] Cancelling already-cancelled registration returns 409
- [ ] Non-owner cannot cancel registration (403)
- [ ] Organizer can view registration for their event
- [ ] Capacity count updates correctly on cancel (frees a slot)
- [ ] Email job is queued on register and cancel
- [ ] All integration tests pass
