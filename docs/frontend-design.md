# Frontend Design Document — Event Registration System

**Stack:** React 18 · TypeScript · Vite · TanStack Query · React Router v6 · Tailwind CSS · Axios · Zod  
**Date:** July 3, 2026

---

## 1. Tech Stack & Rationale

| Technology | Purpose |
|------------|---------|
| **React 18** | UI framework — component model, hooks, concurrent features |
| **TypeScript** | Type safety, shared Zod types with backend |
| **Vite** | Fast dev server, HMR, optimized builds |
| **React Router v6** | Declarative routing, loaders, protected routes |
| **TanStack Query (React Query)** | Server state — caching, refetching, pagination, mutations |
| **Axios** | HTTP client with interceptor pattern |
| **Tailwind CSS** | Utility-first styling, consistent design system |
| **Zod** | Client-side validation (schemas shared/inspired by backend) |
| **React Hook Form** | Performant form state management + Zod integration |
| **Recharts / Chart.js** | Analytics charts (trends, utilization) |
| **date-fns** | Date formatting and manipulation |
| **jsPDF / PapaParse** | Client-side export preview (optional) |

---

## 2. Project Structure

```
src/
├── main.tsx                    # App entry point
├── App.tsx                     # Router + providers
├── routes/
│   ├── index.tsx               # Route definitions
│   └── ProtectedRoute.tsx      # Auth guard wrapper
├── pages/
│   ├── public/
│   │   ├── LandingPage.tsx     # Event listing / hero
│   │   ├── EventDetailPage.tsx # Single event view
│   │   ├── LoginPage.tsx       # Login form
│   │   └── RegisterPage.tsx    # Registration form
│   ├── user/
│   │   ├── DashboardPage.tsx   # My registrations
│   │   ├── ProfilePage.tsx     # Edit profile
│   │   └── NotificationsPage.tsx # Notification history
│   ├── organizer/
│   │   ├── MyEventsPage.tsx    # Organizer's events list
│   │   ├── CreateEventPage.tsx # New event form
│   │   ├── EditEventPage.tsx   # Edit event form
│   │   ├── EventAnalyticsPage.tsx  # Dashboard + trends
│   │   └── EventRegistrationsPage.tsx # Attendee list
│   └── admin/
│       ├── SystemAnalyticsPage.tsx   # Platform-wide metrics
│       └── EmailTemplatesPage.tsx    # Template management
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx       # Header + main + footer
│   │   ├── Header.tsx          # Nav, auth buttons
│   │   ├── Footer.tsx
│   │   └── Sidebar.tsx         # Dashboard sidebar
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Modal.tsx
│   │   ├── Pagination.tsx
│   │   ├── Table.tsx
│   │   ├── Tabs.tsx
│   │   ├── Spinner.tsx
│   │   └── EmptyState.tsx
│   ├── events/
│   │   ├── EventCard.tsx       # Card for listing
│   │   ├── EventForm.tsx       # Shared create/edit form
│   │   └── EventFilters.tsx   # Search + date range
│   ├── auth/
│   │   └── AuthForm.tsx        # Shared login/register form
│   └── analytics/
│       ├── DashboardSummary.tsx    # KPI cards
│       ├── RegistrationTrendsChart.tsx  # Line chart
│       └── DemographicsPie.tsx    # Pie chart
├── hooks/
│   ├── useAuth.ts              # Auth context consumer
│   ├── useEvents.ts            # TanStack Query — events
│   ├── useRegistrations.ts     # TanStack Query — registrations
│   ├── useNotifications.ts     # TanStack Query — notifications
│   └── useAnalytics.ts         # TanStack Query — analytics
├── api/
│   ├── client.ts               # Axios instance + interceptors
│   ├── auth.ts                 # Auth API functions
│   ├── events.ts               # Events API functions
│   ├── registrations.ts        # Registration API functions
│   ├── notifications.ts        # Notification API functions
│   └── analytics.ts            # Analytics API functions
├── contexts/
│   ├── AuthContext.tsx          # Auth state + login/logout
│   └── ThemeContext.tsx         # Dark/light mode
├── schemas/
│   ├── auth.schema.ts          # Zod schemas (mirror backend)
│   ├── event.schema.ts
│   └── registration.schema.ts
├── types/
│   └── index.ts                # Shared TypeScript types
└── utils/
    ├── formatDate.ts
    ├── cn.ts                    # clsx + tailwind-merge
    └── constants.ts
```

---

## 3. Routing Design

```tsx
// routes/index.tsx
<Routes>
  {/* Public */}
  <Route path="/" element={<LandingPage />} />
  <Route path="/events/:id" element={<EventDetailPage />} />
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />

  {/* Authenticated */}
  <Route element={<ProtectedRoute />}>
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/notifications" element={<NotificationsPage />} />
  </Route>

  {/* Organizer */}
  <Route element={<ProtectedRoute roles={['ORGANIZER','ADMIN']} />}>
    <Route path="/organizer/events" element={<MyEventsPage />} />
    <Route path="/organizer/events/new" element={<CreateEventPage />} />
    <Route path="/organizer/events/:id/edit" element={<EditEventPage />} />
    <Route path="/organizer/events/:id/analytics" element={<EventAnalyticsPage />} />
    <Route path="/organizer/events/:id/registrations" element={<EventRegistrationsPage />} />
  </Route>

  {/* Admin */}
  <Route element={<ProtectedRoute roles={['ADMIN']} />}>
    <Route path="/admin/system" element={<SystemAnalyticsPage />} />
    <Route path="/admin/email-templates" element={<EmailTemplatesPage />} />
  </Route>

  <Route path="*" element={<NotFoundPage />} />
</Routes>
```

### Route Table

| Route | Page | Auth | Role | Nav Visibility |
|-------|------|------|------|----------------|
| `/` | LandingPage | ❌ | — | Always |
| `/events/:id` | EventDetailPage | ❌ | — | From event card |
| `/login` | LoginPage | ❌ | — | Guest only |
| `/register` | RegisterPage | ❌ | — | Guest only |
| `/dashboard` | DashboardPage | ✅ | Any | Authenticated |
| `/profile` | ProfilePage | ✅ | Any | User menu |
| `/notifications` | NotificationsPage | ✅ | Any | User menu |
| `/organizer/events` | MyEventsPage | ✅ | ORGANIZER, ADMIN | Organizer nav |
| `/organizer/events/new` | CreateEventPage | ✅ | ORGANIZER, ADMIN | Organizer nav |
| `/organizer/events/:id/edit` | EditEventPage | ✅ | ORGANIZER (owner), ADMIN | From events list |
| `/organizer/events/:id/analytics` | EventAnalyticsPage | ✅ | ORGANIZER (owner), ADMIN | From events list |
| `/organizer/events/:id/registrations` | EventRegistrationsPage | ✅ | ORGANIZER (owner), ADMIN | From events list |
| `/admin/system` | SystemAnalyticsPage | ✅ | ADMIN | Admin nav |
| `/admin/email-templates` | EmailTemplatesPage | ✅ | ADMIN | Admin nav |

---

## 4. Pages — Detailed Design

### 4.1 LandingPage `/`

**Purpose:** Browse and search public events.

**Data Fetching:**
- `useInfiniteQuery` or `useQuery` with pagination — `GET /api/v1/events`
- Refetch on filter change (search, date range, sort)

**Component Tree:**
```
AppLayout
└── LandingPage
    ├── Hero Section (title, subtitle, CTA)
    ├── EventFilters
    │   ├── SearchInput
    │   ├── DateRangePicker
    │   └── SortSelect
    └── EventGrid
        └── EventCard[]  (grid: 1 col mobile, 2 col tablet, 3 col desktop)
            ├── Event image placeholder
            ├── Title, date, location
            ├── Capacity badge (e.g., "90% full")
            └── "View Details" button
        └── Pagination
```

**State:**
- `filters: { search, dateFrom, dateTo, sortBy, sortOrder }` — local state
- Query params synced to URL via `useSearchParams` for shareable links

**Empty State:** "No events found" with illustration + clear filters button.

---

### 4.2 EventDetailPage `/events/:id`

**Purpose:** View full event details and register.

**Data Fetching:**
- `useQuery` — `GET /api/v1/events/:id`
- On register success → invalidate registration queries

**Component Tree:**
```
AppLayout
└── EventDetailPage
    ├── EventHeader
    │   ├── Title
    │   ├── Organizer name
    │   ├── Date (formatted)
    │   └── Location
    ├── EventDescription (rendered text)
    ├── CapacityInfo
    │   ├── Progress bar (filled / capacity)
    │   └── "X of Y spots filled"
    ├── RegisterButton / "Already Registered" badge
    └── RelatedEvents (optional, future)
```

**Auth Behavior:**
- Guest sees "Login to Register" button → redirects to `/login?redirect=/events/:id`
- Authenticated: "Register Now" button
- Already registered: "You're registered!" badge + "Cancel" link
- Event full: "Event Full" disabled button

**Mutations:**
- `useMutation` → `POST /api/v1/events/:id/register`
- On success: toast "Registration confirmed!", invalidate event query
- On error (capacity, duplicate): toast with error message

---

### 4.3 LoginPage `/login`

**Purpose:** User login.

**Component Tree:**
```
AuthLayout (centered card, no nav)
└── LoginPage
    ├── Logo / App name
    ├── AuthForm (mode="login")
    │   ├── EmailInput (validated)
    │   ├── PasswordInput (show/hide toggle)
    │   ├── SubmitButton
    │   └── Error alert
    └── Link to RegisterPage
```

**Logic:**
1. Use `react-hook-form` + `zodResolver` with `loginSchema`
2. On submit → `useMutation` to `POST /api/v1/auth/login`
3. On success → store tokens in `AuthContext` (localStorage)
4. Redirect to `redirect` query param or `/dashboard`
5. On error → show alert with message

**Form Schema:**
```typescript
const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});
```

---

### 4.4 RegisterPage `/register`

**Purpose:** New user registration.

**Component Tree:**
```
AuthLayout
└── RegisterPage
    ├── Logo / App name
    ├── AuthForm (mode="register")
    │   ├── NameInput
    │   ├── EmailInput
    │   ├── PasswordInput (strength indicator)
    │   ├── ConfirmPasswordInput
    │   ├── SubmitButton
    │   └── Error alert
    └── Link to LoginPage
```

**Form Schema:**
```typescript
const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[0-9]/, 'Must contain a number'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
```

**Logic:** Same as login — on success, auto-login and redirect.

---

### 4.5 DashboardPage `/dashboard`

**Purpose:** User views their registrations.

**Data Fetching:**
- `useQuery` — `GET /api/v1/registrations?page=X&limit=20`
- Filter by status (ALL / CONFIRMED / CANCELLED)

**Component Tree:**
```
AppLayout
├── Header (with dashboard nav active)
└── DashboardPage
    ├── PageTitle "My Events"
    ├── StatusTabs [All, Confirmed, Cancelled]
    └── RegistrationList
        └── RegistrationCard[]
            ├── Event title, date, location
            ├── Status badge (green CONFIRMED / red CANCELLED)
            ├── "View Event" link
            └── CancelButton (if CONFIRMED) with confirmation modal
        └── Pagination
```

**Mutations:**
- `useMutation` → `POST /api/v1/registrations/:id/cancel`
- On success: invalidate registrations query, toast "Registration cancelled"
- Cancel requires confirmation modal: "Are you sure? This action cannot be undone."

**Empty State:** "You haven't registered for any events yet" + "Browse Events" CTA.

---

### 4.6 ProfilePage `/profile`

**Purpose:** View and edit profile.

**Data Fetching:**
- `useQuery` — `GET /api/v1/users/me`

**Component Tree:**
```
AppLayout
└── ProfilePage
    ├── ProfileCard
    │   ├── Avatar placeholder (initials)
    │   ├── Name, Email, Role badge
    │   └── "Member since" date
    └── EditProfileForm
        ├── NameInput
        ├── NewPasswordInput (optional)
        ├── ConfirmPasswordInput
        └── SaveButton
```

**Mutations:**
- `useMutation` → `PATCH /api/v1/users/me`
- On success: update auth context, toast "Profile updated"

---

### 4.7 NotificationsPage `/notifications`

**Purpose:** View email notification history.

**Data Fetching:**
- `useInfiniteQuery` — `GET /api/v1/notifications?page=X`
- Scroll-based or button-based pagination

**Component Tree:**
```
AppLayout
└── NotificationsPage
    ├── PageTitle "Notifications"
    ├── FilterTabs [All, Sent, Failed]
    └── NotificationList
        └── NotificationCard[]
            ├── Subject line
            ├── Status icon (sent ✓ / failed ✗)
            ├── Sent timestamp
            ├── Event name
            └── Expandable → full body + "View Event" link
```

**Empty State:** "No notifications yet" — shown when user has no email activity.

---

### 4.8 MyEventsPage `/organizer/events`

**Purpose:** Organizer lists their created events.

**Data Fetching:**
- `useQuery` — `GET /api/v1/events?organizerId=me&page=X`
- Search + filters

**Component Tree:**
```
AppLayout
├── OrganizerSidebar (nav: My Events, Create Event)
└── MyEventsPage
    ├── PageHeader
    │   ├── Title "My Events"
    │   └── "Create Event" button → /organizer/events/new
    ├── EventFilters (search, date)
    └── EventTable
        └── TableRow[]
            ├── Title
            ├── Date
            ├── Registrations (count / capacity)
            ├── Actions dropdown (Edit, Analytics, Registrations, Delete)
        └── Pagination
```

**Row Actions:**
- Edit → `/organizer/events/:id/edit`
- Analytics → `/organizer/events/:id/analytics`
- Registrations → `/organizer/events/:id/registrations`
- Delete → confirmation modal, mutation, invalidate

---

### 4.9 CreateEventPage `/organizer/events/new`

**Purpose:** Create a new event.

**Component Tree:**
```
AppLayout
└── CreateEventPage
    ├── PageTitle "Create Event"
    └── EventForm (mode="create")
        ├── TitleInput
        ├── DescriptionTextarea
        ├── DatePicker (with future-date validation)
        ├── LocationInput
        ├── CapacityInput (number, min 1)
        └── SubmitButton "Create Event"
```

**Form Schema:**
```typescript
const createEventSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  date: z.string().datetime().refine(val => new Date(val) > new Date(), 'Must be in future'),
  location: z.string().min(1).max(300),
  capacity: z.coerce.number().int().min(1).max(100000),
});
```

**Mutations:**
- `useMutation` → `POST /api/v1/events`
- On success → redirect to `/organizer/events/:id` or `/organizer/events` with toast

---

### 4.10 EditEventPage `/organizer/events/:id/edit`

**Purpose:** Edit existing event.

**Data Fetching:**
- `useQuery` — `GET /api/v1/events/:id`

**Component Tree:** Same as CreateEventPage but pre-populated with event data.

**Mutations:**
- `useMutation` → `PATCH /api/v1/events/:id`
- On success → toast "Event updated", redirect to my events

---

### 4.11 EventAnalyticsPage `/organizer/events/:id/analytics`

**Purpose:** View event analytics dashboard.

**Data Fetching:**
- `useQuery` — `GET /api/v1/analytics/events/:id/dashboard` (poll every 30s for real-time feel)
- `useQuery` — `GET /api/v1/analytics/events/:id/trends?period=daily`

**Component Tree:**
```
AppLayout
└── EventAnalyticsPage
    ├── PageHeader (event title + "Back to Events" link)
    ├── DashboardSummary
    │   ├── KPICard "Total Registrations" (450)
    │   ├── KPICard "Capacity Utilization" (90% + progress bar)
    │   ├── KPICard "Active" (430)
    │   └── KPICard "Cancelled" (20)
    ├── RegistrationTrendsChart (Recharts LineChart)
    │   ├── Toggle: Daily / Weekly
    │   └── Date range selector
    ├── ExportSection
    │   ├── Button "Export CSV" → POST /export
    │   ├── Button "Export PDF"
    │   └── ReportStatus (queued / ready / download link)
    └── RegistrationsTable (paginated list of attendees)
```

**Chart Config:**
```typescript
// Recharts LineChart — registrations over time
<LineChart data={trends}>
  <XAxis dataKey="date" />
  <YAxis />
  <Tooltip />
  <Line type="monotone" dataKey="registrations" stroke="#3b82f6" name="Registrations" />
  <Line type="monotone" dataKey="cancellations" stroke="#ef4444" name="Cancellations" />
</LineChart>
```

**Export Flow:**
1. Click "Export CSV" → `useMutation` to `POST /api/v1/analytics/events/:id/export`
2. Response: `{ report_id, estimated_time_seconds: 15 }`
3. Show "Generating..." state with progress
4. Poll `GET /api/v1/analytics/reports/:id/download` every 5s until 200
5. On success: trigger download / show download button

---

### 4.12 EventRegistrationsPage `/organizer/events/:id/registrations`

**Purpose:** View and filter attendee list.

**Data Fetching:**
- `useQuery` — `GET /api/v1/events/:id/registrations?page=X&status=Y`

**Component Tree:**
```
AppLayout
└── EventRegistrationsPage
    ├── PageHeader (event title)
    ├── StatusFilter [All, Confirmed, Cancelled]
    ├── DataTable
    │   ├── Columns: Name, Email, Status, Registered At
    │   └── Rows with status badges
    └── Pagination
```

---

### 4.13 SystemAnalyticsPage `/admin/system`

**Purpose:** Admin platform-wide metrics.

**Data Fetching:**
- `useQuery` — `GET /api/v1/analytics/admin/system` (poll every 60s)

**Component Tree:**
```
AppLayout
└── SystemAnalyticsPage
    ├── PageTitle "System Overview"
    ├── KPIGrid
    │   ├── "Total Users" (1250)
    │   ├── "Total Events" (85)
    │   ├── "Total Registrations" (15200)
    │   └── "Email Delivery Rate" (99.2%)
    ├── RegistrationsTrendChart (monthly)
    └── EmailStatsCard
        ├── Total sent / failed
        └── Delivery rate over time
```

---

### 4.14 EmailTemplatesPage `/admin/email-templates`

**Purpose:** Admin manages email templates.

**Data Fetching:**
- `useQuery` — `GET /api/v1/admin/email-templates`

**Component Tree:**
```
AppLayout
└── EmailTemplatesPage
    ├── PageTitle "Email Templates"
    └── TemplateList
        └── TemplateCard[]
            ├── Template name (e.g., "registration_confirmation")
            ├── Current subject preview
            ├── Variable tags (chips: user_name, event_title, ...)
            ├── "Edit" button → opens Modal
            └── "Delete" button with confirmation
    └── TemplateEditorModal
        ├── NameInput (disabled on edit)
        ├── SubjectInput (with variable autocomplete)
        ├── BodyTextarea (with variable autocomplete)
        ├── Preview pane (rendered with sample data)
        └── Save / Cancel buttons
```

**Variable Autocomplete:** When user types `{{` in subject/body, show dropdown with available variables. Insert as chips/mention tokens.

---

## 5. Authentication Flow

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐
│  Login   │────▶│ AuthContext   │────▶│  localStorage │
│  Page    │     │  storeTokens  │     │  accessToken  │
└──────────┘     └──────┬───────┘     │  refreshToken │
                        │             └──────────────┘
                        ▼
              ┌──────────────────┐
              │ Axios Interceptor │
              │ attach Bearer    │
              │ token to headers │
              └──────────────────┘
                        │
                    ┌───┴───┐
                    │  401  │
                    ▼       ▼
              ┌──────────┐  ┌────────────┐
              │ Refresh  │  │ Redirect to│
              │ token    │  │ /login     │
              │ silently │  └────────────┘
              └────┬─────┘
                   │ success
                   ▼
              ┌──────────┐
              │ Retry    │
              │ original │
              │ request  │
              └──────────┘
```

### AuthContext

```typescript
interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}
```

**On app mount:**
1. Check localStorage for `accessToken`
2. If exists → `GET /api/v1/users/me` to validate and hydrate user
3. If 401 → clear storage, set user to null
4. Set `isLoading = false`

### Axios Interceptor

```typescript
// api/client.ts
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      try {
        const { accessToken } = await refreshTokens();
        error.config.headers.Authorization = `Bearer ${accessToken}`;
        return api(error.config);
      } catch {
        logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
```

### ProtectedRoute

```typescript
function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) return <FullPageSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role))
    return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}
```

---

## 6. API Layer

### `api/client.ts` — Axios Instance

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});
```

### Per-Module API Files

```typescript
// api/events.ts
export const getEvents = (params: EventListParams) =>
  api.get<PaginatedResponse<Event>>('/events', { params }).then(r => r.data);

export const getEvent = (id: string) =>
  api.get<Event>(`/events/${id}`).then(r => r.data);

export const createEvent = (data: CreateEventInput) =>
  api.post<Event>('/events', data).then(r => r.data);

export const updateEvent = (id: string, data: Partial<CreateEventInput>) =>
  api.patch<Event>(`/events/${id}`, data).then(r => r.data);

export const deleteEvent = (id: string) =>
  api.delete(`/events/${id}`);
```

---

## 7. TanStack Query Hooks

```typescript
// hooks/useEvents.ts
export function useEvents(params: EventListParams) {
  return useQuery({
    queryKey: ['events', params],
    queryFn: () => getEvents(params),
    keepPreviousData: true,  // smooth pagination
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: ['events', id],
    queryFn: () => getEvent(id),
    enabled: !!id,
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEvent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
```

### Mutation Invalidation Map

| Mutation | Invalidates |
|----------|-------------|
| Register for event | `['events', eventId]`, `['registrations']` |
| Cancel registration | `['registrations']`, `['events', eventId]` |
| Create event | `['events']` |
| Update event | `['events', eventId]`, `['events']` |
| Delete event | `['events']` |
| Update profile | `['users', 'me']` |

---

## 8. State Management Strategy

| State Type | Solution | Examples |
|------------|----------|---------|
| **Server state** | TanStack Query | Events, registrations, notifications, analytics |
| **Auth state** | React Context | User object, tokens, login/logout |
| **UI state** | Local `useState` | Modals, filters, tabs, dropdowns |
| **Form state** | React Hook Form | All form inputs + validation |
| **URL state** | `useSearchParams` | Pagination page, filters, search query |
| **Theme** | React Context | Dark/light mode toggle |

**No Redux or Zustand needed** — TanStack Query + Context cover all use cases.

---

## 9. Shared UI Components

### Design System Colors (Tailwind)

```typescript
// tailwind.config.ts
{
  theme: {
    extend: {
      colors: {
        primary: { 50: '...', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8' },
        success: '#22c55e',
        warning: '#f59e0b',
        danger: '#ef4444',
      }
    }
  }
}
```

### Component Specifications

**Button:**
```
Props: variant (primary | secondary | outline | ghost | danger), size (sm | md | lg), loading, disabled, icon
States: default, hover, active, disabled, loading (spinner + text)
```

**Input:**
```
Props: label, error, placeholder, type, icon, helperText
States: default, focused, error, disabled
Render: label → icon → input → error message
```

**Card:**
```
Props: padding (sm | md | lg), hoverable, onClick
Slots: header, body, footer
```

**Badge:**
```
Props: variant (success | warning | danger | info | neutral), size (sm | md)
Used for: Registration status, role labels, capacity levels
```

**Modal:**
```
Props: open, onClose, title, size (sm | md | lg | full)
Slots: header (title + close), body, footer (actions)
Behavior: click outside to close, ESC key, focus trap, body scroll lock
```

**Pagination:**
```
Props: page, totalPages, onPageChange
Render: Prev | 1 ... 3 4 5 ... 10 | Next
```

**DataTable:**
```
Props: columns[], data[], loading, onSort, sortColumn, sortDirection
Features: sortable headers, loading skeleton rows, empty state
```

**EmptyState:**
```
Props: icon, title, description, action (button label + onClick)
```

---

## 10. Form Patterns

### Form + Zod Integration

```typescript
// Every form follows this pattern:
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

function EventForm({ mode, defaultValues, onSubmit }: Props) {
  const form = useForm({
    resolver: zodResolver(mode === 'create' ? createEventSchema : updateEventSchema),
    defaultValues: defaultValues ?? { title: '', description: '', date: '', location: '', capacity: undefined },
  });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <InputField label="Title" error={form.formState.errors.title?.message} {...form.register('title')} />
      <TextareaField label="Description" {...form.register('description')} />
      <Button type="submit" loading={form.formState.isSubmitting}>
        {mode === 'create' ? 'Create Event' : 'Save Changes'}
      </Button>
    </form>
  );
}
```

### Toast Pattern (Success / Error feedback)

```typescript
// Wrapper around mutation + toast
function useRegisterForEvent(eventId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: () => registerForEvent(eventId),
    onSuccess: () => {
      toast.success('Registration confirmed! Check your email.');
      queryClient.invalidateQueries({ queryKey: ['events', eventId] });
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Registration failed');
    },
  });
}
```

---

## 11. Layout Structure

```
AppLayout
├── Header
│   ├── Logo / App Name (link to /)
│   ├── Nav
│   │   ├── Events (link to /)
│   │   └── (authenticated) Dashboard
│   └── AuthSection
│       ├── (guest) Login | Register
│       └── (authenticated) UserMenu
│           ├── Dashboard
│           ├── My Profile
│           ├── Notifications (with unread count)
│           ├── (organizer) ───────
│           ├── (organizer) My Events
│           ├── (admin) ───────
│           ├── (admin) System Overview
│           ├── (admin) Email Templates
│           └── Logout
├── main (flex-grow, min-h-screen)
│   └── <Outlet /> (page content)
└── Footer
    ├── Copyright
    └── Links
```

### Responsive Breakpoints

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Mobile | < 640px | Single column, hamburger menu |
| Tablet | 640-1024px | 2 column grid, condensed sidebar |
| Desktop | > 1024px | Full layout, persistent sidebar |

---

## 12. Loading & Error States

### Global Loading

```typescript
// FullPageSpinner — used by ProtectedRoute during auth check
function FullPageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Spinner size="lg" />
    </div>
  );
}
```

### Per-Query Pattern

```typescript
function EventDetailPage() {
  const { id } = useParams();
  const { data: event, isLoading, isError, error } = useEvent(id!);

  if (isLoading) return <EventDetailSkeleton />;  // shimmer placeholder
  if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  if (!event) return <Navigate to="/404" />;

  return <EventDetail event={event} />;
}
```

### Skeleton Components

Each page has a skeleton variant that mimics the layout with animated `bg-gray-200` placeholders. Used during initial load for better perceived performance.

---

## 13. Error Pages

### 404 NotFoundPage

**Route:** `*` (catch-all)

**Component Tree:**
```
AppLayout (minimal)
└── NotFoundPage
    ├── Large "404" text
    ├── "Page not found" message
    ├── "The page you're looking for doesn't exist."
    └── "Go Home" button
```

### ErrorBoundary

Wraps each route. Catches render errors and shows fallback UI instead of white screen.

```typescript
function RouteErrorBoundary({ children }) {
  return (
    <ErrorBoundary
      fallback={
        <ErrorState
          title="Something went wrong"
          action={{ label: "Reload", onClick: () => window.location.reload() }}
        />
      }
    >
      {children}
    </ErrorBoundary>
  );
}
```

---

## 14. Performance Considerations

| Technique | Implementation |
|-----------|----------------|
| **Code splitting** | `React.lazy` per page route |
| **Persistent cache** | TanStack Query `gcTime` keeps data for 5 min after unmount |
| **Pagination** | Server-side pagination, `keepPreviousData` for smooth transitions |
| **Debounced search** | 300ms debounce on search input before API call |
| **Image lazy loading** | Native `loading="lazy"` on images |
| **Bundle analysis** | `vite-plugin-visualizer` to track bundle size |
| **Memoization** | `React.memo` on list items (EventCard, TableRow) |

---

## 15. Files to Create (Summary)

```
src/
├── main.tsx
├── App.tsx
├── routes/
│   ├── index.tsx
│   └── ProtectedRoute.tsx
├── pages/
│   ├── public/
│   │   ├── LandingPage.tsx
│   │   ├── EventDetailPage.tsx
│   │   ├── LoginPage.tsx
│   │   └── RegisterPage.tsx
│   ├── user/
│   │   ├── DashboardPage.tsx
│   │   ├── ProfilePage.tsx
│   │   └── NotificationsPage.tsx
│   ├── organizer/
│   │   ├── MyEventsPage.tsx
│   │   ├── CreateEventPage.tsx
│   │   ├── EditEventPage.tsx
│   │   ├── EventAnalyticsPage.tsx
│   │   └── EventRegistrationsPage.tsx
│   └── admin/
│       ├── SystemAnalyticsPage.tsx
│       └── EmailTemplatesPage.tsx
├── components/
│   ├── layout/ (AppLayout, Header, Footer, Sidebar)
│   ├── ui/ (Button, Input, Card, Badge, Modal, Table, Pagination, Spinner, EmptyState, Tabs)
│   ├── events/ (EventCard, EventForm, EventFilters)
│   ├── auth/ (AuthForm)
│   └── analytics/ (DashboardSummary, RegistrationTrendsChart, DemographicsPie)
├── hooks/
│   ├── useAuth.ts
│   ├── useEvents.ts
│   ├── useRegistrations.ts
│   ├── useNotifications.ts
│   └── useAnalytics.ts
├── api/
│   ├── client.ts
│   ├── auth.ts
│   ├── events.ts
│   ├── registrations.ts
│   ├── notifications.ts
│   └── analytics.ts
├── contexts/
│   ├── AuthContext.tsx
│   └── ThemeContext.tsx
├── schemas/
│   ├── auth.schema.ts
│   ├── event.schema.ts
│   └── registration.schema.ts
├── types/
│   └── index.ts
└── utils/
    ├── formatDate.ts
    ├── cn.ts
    └── constants.ts
```

**Total: ~55 files**
