# Spec 005 — Analytics & Reporting

**Phase:** 4 (Analytics & Reporting)
**Estimated:** 3 days
**Dependencies:** Spec 001, Spec 002, Spec 003

---

## Objective

Provide real-time analytics dashboards for event organizers, report generation and export (CSV/PDF), and system-wide metrics for admins.

---

## Prisma Models

```prisma
model AnalyticsReport {
  id           String   @id @default(uuid())
  reportType   String   // "attendee_list" | "summary"
  format       String   // "csv" | "pdf"
  dataSnapshot Json     @default("{}")
  fileUrl      String?
  generatedAt  DateTime @default(now())

  eventId       String
  generatedById String
  event         Event @relation(fields: [eventId], references: [id])
  generatedBy   User  @relation(fields: [generatedById], references: [id])

  @@index([eventId])
  @@index([generatedById])
}
```

---

## API Endpoints

### GET /api/v1/analytics/events/:id/dashboard

**Auth:** ORGANIZER (own events), ADMIN

**Response 200:**
```json
{
  "event_id": "uuid",
  "event_title": "Tech Conference 2026",
  "summary": {
    "total_registrations": 450,
    "capacity": 500,
    "utilization_percentage": 90.0,
    "cancelled_registrations": 20,
    "current_active": 430
  },
  "demographics": {},
  "last_updated": "2026-07-03T14:00:00Z"
}
```

**Logic:**
1. authenticate + authorize(ORGANIZER, ADMIN)
2. Verify event ownership (ORGANIZER) or skip (ADMIN)
3. Check Redis cache `analytics:dashboard:{eventId}` → return if hit
4. Run Prisma aggregation:
   - total CONFIRMED registrations
   - total CANCELLED registrations
   - capacity from event
   - calculate utilization %
5. Cache result in Redis (TTL: 5 min)
6. Return dashboard data

---

### GET /api/v1/analytics/events/:id/trends

**Auth:** ORGANIZER (own events), ADMIN

**Query Parameters:**

| Param | Type | Description |
|-------|------|-------------|
| period | string | "daily" | "weekly" (default: daily) |
| from | ISO string | Start date |
| to | ISO string | End date |

**Response 200:**
```json
{
  "event_id": "uuid",
  "period": "daily",
  "data": [
    { "date": "2026-07-01", "registrations": 15, "cancellations": 1 },
    { "date": "2026-07-02", "registrations": 22, "cancellations": 0 }
  ]
}
```

**Logic:**
1. authenticate + authorize
2. Verify ownership
3. Check Redis cache `analytics:trends:{eventId}:{period}` → return if hit
4. Query Registrations grouped by date (truncated to period)
5. Cache in Redis (TTL: 10 min)
6. Return trend data

---

### POST /api/v1/analytics/events/:id/export

**Auth:** ORGANIZER (own events), ADMIN

**Request Body:**
```json
{
  "report_type": "attendee_list",
  "format": "csv",
  "filters": {
    "status": "confirmed",
    "registered_after": "2026-07-01T00:00:00Z"
  }
}
```

**Validation:**
- report_type: "attendee_list" | "summary"
- format: "csv" | "pdf"
- filters: optional object

**Response 202:**
```json
{
  "message": "Report generation queued",
  "report_id": "uuid",
  "estimated_time_seconds": 15
}
```

**Logic:**
1. authenticate + authorize
2. Verify ownership
3. Validate request body
4. Create AnalyticsReport record with status "processing"
5. Add job to `report` Bull queue
6. Return 202 with report_id

---

### GET /api/v1/analytics/reports/:id/download

**Auth:** ORGANIZER (own reports), ADMIN

**Response:** File download with appropriate Content-Type

**Logic:**
1. authenticate + authorize
2. Find report → 404 if not found
3. Verify ownership
4. If report still generating → 409 `{ code: "REPORT_NOT_READY" }`
5. Stream file from storage (local/S3) or generate from dataSnapshot
6. Set Content-Disposition for download

---

### GET /api/v1/analytics/admin/system

**Auth:** ADMIN only

**Response 200:**
```json
{
  "total_users": 1250,
  "total_events": 85,
  "total_registrations": 15200,
  "email_delivery_rate": 99.2,
  "registrations_trend": [{ "month": "2026-06", "count": 3200 }],
  "last_updated": "..."
}
```

**Logic:**
1. authenticate + authorize(ADMIN)
2. Check Redis cache `analytics:system` → return if hit
3. Run Prisma aggregation queries across all tables
4. Cache in Redis (TTL: 15 min)
5. Return system metrics

---

## Report Worker

### `jobs/report.worker.ts`

```typescript
interface ReportJobData {
  reportId: string;
  eventId: string;
  reportType: 'attendee_list' | 'summary';
  format: 'csv' | 'pdf';
  filters?: { status?: string; registered_after?: string };
}
```

**Worker Logic:**
1. Fetch registrations with user data based on filters
2. If reportType = "attendee_list":
   - Build array of { name, email, status, registeredAt }
   - If CSV: convert to CSV string with headers
   - If PDF: generate PDF with table layout
3. If reportType = "summary":
   - Compute summary stats
   - Generate formatted document
4. Save file to disk (or S3) at path `reports/{reportId}.{format}`
5. Update AnalyticsReport with fileUrl + dataSnapshot
6. Invalidate analytics cache for this event

---

## Caching Strategy

| Key Pattern | TTL | Invalidated By |
|-------------|-----|----------------|
| `analytics:dashboard:{eventId}` | 5 min | New registration/cancellation |
| `analytics:trends:{eventId}:{period}` | 10 min | New registration/cancellation |
| `analytics:system` | 15 min | Manual |

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/schemas/analytics.schema.ts` | Zod schemas |
| `src/repositories/analytics.repository.ts` | Prisma aggregation queries |
| `src/services/analytics.service.ts` | Analytics business logic |
| `src/controllers/analytics.controller.ts` | Analytics request handlers |
| `src/routes/analytics.routes.ts` | Analytics route definitions |
| `src/jobs/report.worker.ts` | Bull queue processor for exports |
| `src/utils/pdf.ts` | PDF generation utility |

---

## Acceptance Criteria

- [ ] Dashboard endpoint returns summary with utilization %
- [ ] Dashboard data is cached (subsequent calls < 50ms)
- [ ] Trends endpoint returns daily/weekly registration data
- [ ] Cache invalidates on new registration
- [ ] Export endpoint queues report generation and returns 202
- [ ] CSV export downloads valid CSV file
- [ ] PDF export downloads valid PDF file
- [ ] Download endpoint serves generated file
- [ ] ADMIN can access /admin/system endpoint
- [ ] ORGANIZER cannot access other organizer's analytics (403)
- [ ] Non-ORGANIZER user gets 403 on analytics endpoints
- [ ] All integration tests pass
