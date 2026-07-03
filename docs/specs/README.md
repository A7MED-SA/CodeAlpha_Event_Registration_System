# Project Plan — Event Registration System

**Backend:** Express.js · TypeScript · Zod · Prisma · PostgreSQL · Redis · Bull  
**Frontend:** React 18 · TypeScript · Vite · TanStack Query · React Router v6 · Tailwind CSS · Axios · Zod

---

## Spec Index

### Backend

| # | Spec | Phase | Duration | Dependencies |
|---|------|-------|----------|-------------|
| 000 | [Project Setup & Configuration](./000-project-setup.md) | 1 — Foundation | 2 days | None |
| 001 | [Authentication & User Management](./001-auth.md) | 1 — Foundation | 2 days | 000 |
| 002 | [Event Management](./002-event-management.md) | 2 — Core Features | 2 days | 001 |
| 003 | [Registration Management](./003-registration.md) | 2 — Core Features | 1 day | 001, 002 |
| 004 | [Email Notification System](./004-email-notifications.md) | 3 — Email System | 3 days | 001, 003 |
| 005 | [Analytics & Reporting](./005-analytics.md) | 4 — Analytics | 3 days | 001, 002, 003 |
| 006 | [Admin Features](./006-admin.md) | 5 — Admin, Polish & Deployment | 2 days | 001, 004 |

### Frontend

| # | Spec | Phase | Duration | Dependencies |
|---|------|-------|----------|-------------|
| 007 | [Frontend Project Setup](./007-frontend-setup.md) | F1 — Foundation | 1 day | None |
| 008 | [API Layer & Types](./008-api-layer.md) | F1 — Foundation | 1 day | 007 |
| 009 | [UI Components Library](./009-ui-components.md) | F1 — Foundation | 2 days | 007 |
| 010 | [Authentication UI](./010-auth-ui.md) | F2 — Auth | 2 days | 007, 008, 009 |
| 011 | [Public Pages](./011-public-pages.md) | F3 — Public Pages | 2 days | 008, 009, 010 |
| 012 | [User Dashboard](./012-user-dashboard.md) | F4 — User Pages | 2 days | 008, 009, 010, 011 |
| 013 | [Organizer Pages](./013-organizer-pages.md) | F5 — Organizer Pages | 3 days | 008, 009, 010, 011 |
| 014 | [Admin Pages](./014-admin-pages.md) | F6 — Admin Pages | 2 days | 008, 009, 010, 011, 013 |

---

## Timeline

```
Week 1-2  │ Phase 1: Foundation (Backend)     │ Spec 000, 001
Week 3-4  │ Phase 2: Core Features            │ Spec 002, 003
Week 5    │ Phase 3: Email System             │ Spec 004
Week 6    │ Phase 4: Analytics                │ Spec 005
Week 7    │ Phase F1: Frontend Foundation      │ Spec 007, 008, 009
Week 8    │ Phase F2-F3: Auth + Public Pages   │ Spec 010, 011
Week 9    │ Phase F4-F5: User + Organizer      │ Spec 012, 013
Week 10   │ Phase F6 + Polish + Deployment     │ Spec 014, 006
```

**Total:** 10 weeks

---

## Dependency Graph

```
000 (Backend Setup)
 └── 001 (Auth)
      ├── 002 (Events)
      │    └── 003 (Registration)
      │         ├── 004 (Email)
      │         │    └── 006 (Admin)
      │         └── 005 (Analytics)
      └── 006 (Admin)

007 (Frontend Setup)
 └── 008 (API Layer)
 └── 009 (UI Components)
      └── 010 (Auth UI)
           ├── 011 (Public Pages)
           │    ├── 012 (User Dashboard)
           │    └── 013 (Organizer Pages)
           │         └── 014 (Admin Pages)
           └── ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```

---

## File Creation Order (Per Spec)

### Spec 007 — Frontend Setup
- `vite.config.ts`, `tsconfig.json`, `.env`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`
- `src/routes/index.tsx`, `src/routes/ProtectedRoute.tsx` (placeholder)
- `src/components/layout/AppLayout.tsx`, `Header.tsx`, `Footer.tsx`
- `src/utils/cn.ts`, `formatDate.ts`, `constants.ts`

### Spec 008 — API Layer
- `src/api/client.ts`
- `src/types/index.ts`
- `src/schemas/auth.schema.ts`, `event.schema.ts`, `registration.schema.ts`
- `src/api/auth.ts`, `events.ts`, `registrations.ts`, `notifications.ts`, `analytics.ts`

### Spec 009 — UI Components
- `src/components/ui/Button.tsx`, `Input.tsx`, `Card.tsx`, `Badge.tsx`
- `src/components/ui/Modal.tsx`, `Table.tsx`, `Pagination.tsx`, `Tabs.tsx`
- `src/components/ui/Spinner.tsx`, `EmptyState.tsx`

### Spec 010 — Auth UI
- `src/contexts/AuthContext.tsx`
- `src/hooks/useAuth.ts`
- `src/routes/ProtectedRoute.tsx` (full impl)
- `src/components/auth/AuthForm.tsx`
- `src/pages/public/LoginPage.tsx`, `RegisterPage.tsx`

### Spec 011 — Public Pages
- `src/hooks/useEvents.ts`
- `src/components/events/EventCard.tsx`, `EventFilters.tsx`
- `src/pages/public/LandingPage.tsx`, `EventDetailPage.tsx`
- `src/pages/public/NotFoundPage.tsx`

### Spec 012 — User Dashboard
- `src/hooks/useRegistrations.ts`, `useNotifications.ts`
- `src/pages/user/DashboardPage.tsx`, `ProfilePage.tsx`, `NotificationsPage.tsx`

### Spec 013 — Organizer Pages
- `src/hooks/useAnalytics.ts`
- `src/components/events/EventForm.tsx`
- `src/components/analytics/DashboardSummary.tsx`, `RegistrationTrendsChart.tsx`
- `src/pages/organizer/MyEventsPage.tsx`, `CreateEventPage.tsx`, `EditEventPage.tsx`
- `src/pages/organizer/EventAnalyticsPage.tsx`, `EventRegistrationsPage.tsx`

### Spec 014 — Admin Pages
- `src/pages/admin/SystemAnalyticsPage.tsx`
- `src/pages/admin/EmailTemplatesPage.tsx`

---

## How to Use These Specs

1. **Backend first** — complete Spec 000 → 006 before starting frontend
2. **Or parallel** — Spec 007, 008, 009 can start once backend contracts are clear
3. **Each spec contains:**
   - **Objective** — what you're building
   - **Tasks** — step-by-step implementation
   - **Component tree** — visual hierarchy
   - **Data flow** — hooks, queries, mutations
   - **States** — loading, empty, error, edge cases
   - **Files to create** — checklist
   - **Acceptance criteria** — what to verify
4. Run `npm run typecheck` after each spec
5. Use `npm run dev` during development
