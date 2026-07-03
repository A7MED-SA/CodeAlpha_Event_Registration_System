# Spec 002 — Event Management

**Phase:** 2 (Core Features)
**Estimated:** 2 days
**Dependencies:** Spec 001

---

## Objective

Implement full CRUD for events. Organizers can create, update, delete, and list events. Any user (including unauthenticated) can browse events and view details.

---

## Prisma Models

```prisma
model Event {
  id          String   @id @default(uuid())
  title       String
  description String?
  date        DateTime
  location    String
  capacity    Int
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  organizerId String
  organizer   User @relation(fields: [organizerId], references: [id])

  registrations Registration[]
}
```

---

## API Endpoints

### GET /api/v1/events

**Auth:** Optional (public listing)

**Query Parameters:**

| Param | Type | Description |
|-------|------|-------------|
| page | number | Default 1 |
| limit | number | Default 20, max 100 |
| search | string | Search title/location |
| dateFrom | ISO string | Filter start date |
| dateTo | ISO string | Filter end date |
| sortBy | string | date, title, createdAt (default: date) |
| sortOrder | string | asc, desc (default: asc) |

**Response 200:**
```json
{
  "data": [{ "id": "...", "title": "...", "date": "...", "location": "...", "capacity": 500, "registrationsCount": 42 }],
  "meta": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
}
```

**Logic:**
1. Build Prisma where clause from filters
2. Paginated query with registrations count (nested _count)
3. Return data + meta

---

### GET /api/v1/events/:id

**Auth:** Optional

**Response 200:**
```json
{
  "id": "...",
  "title": "Tech Conference 2026",
  "description": "Annual tech conference",
  "date": "2026-08-15T09:00:00Z",
  "location": "Convention Center, NY",
  "capacity": 500,
  "registrationsCount": 42,
  "organizer": { "id": "...", "name": "John Org" },
  "createdAt": "..."
}
```

**Logic:**
1. Find event by UUID → 404 if not found
2. Include registrations count and organizer name
3. Return event

---

### POST /api/v1/events

**Auth:** ORGANIZER, ADMIN

**Request Body:**
```json
{
  "title": "Tech Conference 2026",
  "description": "Annual tech conference",
  "date": "2026-08-15T09:00:00Z",
  "location": "Convention Center, NY",
  "capacity": 500
}
```

**Validation (Zod):**
- title: min 3, max 200 chars
- description: optional, max 2000 chars
- date: valid ISO datetime, must be in the future
- location: min 1, max 300 chars
- capacity: integer, min 1, max 100000

**Response 201:** Created event object

**Logic:**
1. authenticate + authorize(ORGANIZER, ADMIN)
2. Validate with Zod schema
3. Create event with `organizerId` from `req.user.userId`
4. Return created event

---

### PATCH /api/v1/events/:id

**Auth:** ORGANIZER (own events only), ADMIN

**Request Body (partial):**
```json
{
  "title": "Updated Conference Title",
  "capacity": 600
}
```

**Response 200:** Updated event object

**Logic:**
1. authenticate + authorize
2. Find event → 404 if not found
3. If role is ORGANIZER, verify `event.organizerId === req.user.userId` → 403 if not owner
4. Validate with Zod (partial schema)
5. Update event
6. Return updated event

---

### DELETE /api/v1/events/:id

**Auth:** ORGANIZER (own events only), ADMIN

**Response 204:** No content

**Logic:**
1. authenticate + authorize
2. Find event → 404 if not found
3. If ORGANIZER, verify ownership → 403
4. Delete event (cascades registrations)
5. Return 204

---

### GET /api/v1/events/:id/registrations

**Auth:** ORGANIZER (own events only), ADMIN

**Response 200:**
```json
{
  "data": [{ "id": "...", "user": { "name": "...", "email": "..." }, "status": "CONFIRMED", "createdAt": "..." }],
  "meta": { "page": 1, "limit": 20, "total": 42 }
}
```

**Logic:**
1. authenticate + authorize
2. Verify ownership (ORGANIZER) or skip check (ADMIN)
3. Paginated query of registrations with user info
4. Return data

---

## Schemas

### `schemas/event.schema.ts`

```typescript
export const createEventSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    description: z.string().max(2000).optional(),
    date: z.string().datetime().refine(val => new Date(val) > new Date(), {
      message: 'Event date must be in the future',
    }),
    location: z.string().min(1).max(300),
    capacity: z.number().int().min(1).max(100000),
  }),
});

export const updateEventSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200).optional(),
    description: z.string().max(2000).optional(),
    date: z.string().datetime().optional(),
    location: z.string().min(1).max(300).optional(),
    capacity: z.number().int().min(1).max(100000).optional(),
  }),
});

export const eventParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const listEventsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional(),
    sortBy: z.enum(['date', 'title', 'createdAt']).default('date'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  }),
});
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/schemas/event.schema.ts` | Zod schemas for events |
| `src/repositories/event.repository.ts` | Prisma event queries |
| `src/services/event.service.ts` | Event business logic |
| `src/controllers/event.controller.ts` | Event request handlers |
| `src/routes/event.routes.ts` | Event route definitions |

---

## Acceptance Criteria

- [ ] Unauthenticated users can browse events (paginated)
- [ ] Unauthenticated users can view event details
- [ ] ORGANIZER can create events
- [ ] ATTENDEE cannot create events (403)
- [ ] Event creator can update their own events
- [ ] Event creator can delete their own events
- [ ] ADMIN can update/delete any event
- [ ] Non-owner ORGANIZER gets 403 on update/delete
- [ ] Past dates rejected on create
- [ ] Search and date filters work on list
- [ ] GET /events/:id/registrations returns paginated list for owner
- [ ] All integration tests pass
