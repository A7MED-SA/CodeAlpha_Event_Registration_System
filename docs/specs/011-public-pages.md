# Spec 011 — Public Pages (Landing + Event Detail)

**Phase:** Frontend — Features
**Estimated:** 2 days
**Dependencies:** Spec 008, Spec 009, Spec 010

---

## Objective

Build the public-facing pages: event listing with search/filter/pagination and event detail page with registration flow.

---

## Tasks

### 1. TanStack Query Hooks

```typescript
// src/hooks/useEvents.ts
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query'
import * as eventsApi from '../api/events'
import type { EventListParams } from '../types'

export function useEvents(params: EventListParams) {
  return useQuery({
    queryKey: ['events', params],
    queryFn: () => eventsApi.getEvents(params),
    keepPreviousData: true,
  })
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: ['events', id],
    queryFn: () => eventsApi.getEvent(id),
    enabled: !!id,
  })
}
```

### 2. LandingPage `/`

**Route:** `/`

**Data Fetching:**
- `useEvents(filters)` — paginated, filterable
- Re-fetches when filters change

**Component Tree:**
```
AppLayout
└── LandingPage
    ├── Hero Section
    │   ├── Title: "Discover & Register for Events"
    │   ├── Subtitle: "..."
    │   └── CTA: "Browse Events" (scrolls down)
    ├── EventFilters
    │   ├── SearchInput → debounced 300ms
    │   ├── DateRangePicker (from/to)
    │   └── SortSelect (Date ↑, Date ↓, Title A-Z)
    └── EventGrid (conditional)
        ├── Loading: 6 x EventCardSkeleton (shimmer)
        ├── Empty: <EmptyState title="No events found" action="Clear filters" />
        ├── Error: <ErrorState message={...} onRetry={refetch} />
        └── Data: EventCard[] (grid)
            └── Pagination
```

**EventCard Component:**
```
┌──────────────────────────┐
│                          │
│  Event Title          ▼  │
│  Aug 15, 2026 · 9:00 AM  │
│  Convention Center, NY   │
│                          │
│  ████████░░ 90% full     │
│  450 / 500 registered    │
│                          │
│  [View Details]          │
└──────────────────────────┘
```

```typescript
// src/components/events/EventCard.tsx
interface EventCardProps {
  event: Event
}

export default function EventCard({ event }: EventCardProps) {
  const utilization = event.registrationsCount
    ? Math.round((event.registrationsCount / event.capacity) * 100)
    : 0

  return (
    <Card hoverable padding="md" className="flex flex-col gap-3">
      <div className="flex justify-between items-start">
        <h3 className="font-semibold text-lg">{event.title}</h3>
        <Badge variant={utilization >= 90 ? 'warning' : 'success'} size="sm">
          {utilization}% full
        </Badge>
      </div>

      <div className="text-gray-500 text-sm space-y-1">
        <p>📅 {formatEventDate(event.date)}</p>
        <p>📍 {event.location}</p>
      </div>

      <div className="space-y-1">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-500 rounded-full h-2 transition-all"
            style={{ width: `${Math.min(utilization, 100)}%` }}
          />
        </div>
        <p className="text-sm text-gray-500">
          {event.registrationsCount ?? 0} / {event.capacity} registered
        </p>
      </div>

      <Link
        to={`/events/${event.id}`}
        className="text-primary-600 hover:text-primary-700 font-medium text-sm mt-auto"
      >
        View Details →
      </Link>
    </Card>
  )
}
```

**EventFilters Component:**
```typescript
// src/components/events/EventFilters.tsx
interface EventFiltersProps {
  filters: EventListParams
  onChange: (filters: EventListParams) => void
}

// Debounced search input + date inputs + sort select
// All changes call onChange which updates parent state + URL params
```

**State Management:**
```typescript
function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters: EventListParams = {
    page: Number(searchParams.get('page')) || 1,
    search: searchParams.get('search') || undefined,
    dateFrom: searchParams.get('dateFrom') || undefined,
    dateTo: searchParams.get('dateTo') || undefined,
    sortBy: (searchParams.get('sortBy') as any) || 'date',
    sortOrder: (searchParams.get('sortOrder') as any) || 'asc',
  }

  const { data, isLoading, isError, error, refetch } = useEvents(filters)

  const updateFilters = (update: Partial<EventListParams>) => {
    const next = { ...filters, ...update }
    // Remove undefined keys, update URL params
    setSearchParams(Object.fromEntries(
      Object.entries(next).filter(([_, v]) => v !== undefined)
    ))
  }
}
```

### 3. EventDetailPage `/events/:id`

**Route:** `/events/:id`

**Data Fetching:**
- `useEvent(id)` — event details
- Auth context for register button logic

**Component Tree:**
```
AppLayout
└── EventDetailPage
    ├── Loading: EventDetailSkeleton
    ├── Error: ErrorState with retry
    ├── NotFound: Navigate to /404
    └── Data:
        ├── Back button "← All Events"
        ├── EventHeader
        │   ├── Title (text-3xl font-bold)
        │   ├── Organizer name
        │   └── Category/type (future)
        ├── EventMeta
        │   ├── 📅 Date + time
        │   ├── 📍 Location
        │   └── 👤 Organized by {name}
        ├── CapacityCard
        │   ├── Progress bar (color-coded: green <80%, yellow <95%, red >=95%)
        │   ├── "{active} of {capacity} spots filled"
        │   └── "{available} spots remaining"
        ├── DescriptionSection (rendered text, preserved whitespace)
        ├── RegisterSection (sticky on mobile)
        │   ├── Guest: "Login to Register" → /login?redirect=/events/:id
        │   ├── Already registered: "✅ You're registered!" + Cancel button
        │   ├── Event full: "Event Full" disabled button
        │   └── Can register: "Register Now" primary button
        └── ShareSection (optional)
```

**Registration Logic:**
```typescript
function RegisterSection({ eventId, isRegistered, isFull }: Props) {
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()
  const [showConfirm, setShowConfirm] = useState(false)

  const register = useMutation({
    mutationFn: () => registerForEvent(eventId),
    onSuccess: () => {
      toast.success('Registration confirmed! Check your email.')
      queryClient.invalidateQueries({ queryKey: ['events', eventId] })
      queryClient.invalidateQueries({ queryKey: ['registrations'] })
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || 'Registration failed')
    },
  })

  if (!isAuthenticated) {
    return (
      <Link to={`/login?redirect=${encodeURIComponent(`/events/${eventId}`)}`}>
        <Button variant="primary" className="w-full">Login to Register</Button>
      </Link>
    )
  }

  if (isRegistered) {
    return (
      <div className="flex items-center gap-3">
        <Badge variant="success">✅ You're registered!</Badge>
        <Button variant="outline" size="sm" onClick={() => setShowConfirm(true)}>
          Cancel Registration
        </Button>
      </div>
    )
  }

  if (isFull) {
    return <Button variant="outline" disabled className="w-full">Event Full</Button>
  }

  return (
    <>
      <Button
        variant="primary"
        className="w-full"
        loading={register.isPending}
        onClick={() => register.mutate()}
      >
        Register Now
      </Button>
    </>
  )
}
```

**Cancel Confirmation Modal:**
```typescript
// Confirmation dialog before cancel
<Modal open={showConfirm} onClose={() => setShowConfirm(false)} title="Cancel Registration" size="sm">
  <p>Are you sure you want to cancel your registration?</p>
  <Modal.Footer>
    <Button variant="outline" onClick={() => setShowConfirm(false)}>Keep Registration</Button>
    <Button variant="danger" onClick={handleCancel}>Yes, Cancel</Button>
  </Modal.Footer>
</Modal>
```

### 4. NotFoundPage

**Route:** `*` (catch-all)

```typescript
// src/pages/public/NotFoundPage.tsx
export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <h1 className="text-8xl font-bold text-gray-200">404</h1>
      <h2 className="text-2xl font-semibold mt-4">Page Not Found</h2>
      <p className="text-gray-500 mt-2">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-6">
        <Button>Go Home</Button>
      </Link>
    </div>
  )
}
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/hooks/useEvents.ts` | TanStack Query hooks for events |
| `src/components/events/EventCard.tsx` | Event card for grid listing |
| `src/components/events/EventFilters.tsx` | Search + filter bar |
| `src/pages/public/LandingPage.tsx` | Event listing page |
| `src/pages/public/EventDetailPage.tsx` | Event detail + register |
| `src/pages/public/NotFoundPage.tsx` | 404 page |

---

## Acceptance Criteria

- [ ] Landing page shows paginated event grid
- [ ] Search input debounces 300ms before API call
- [ ] Date filters + sort work correctly
- [ ] URL params sync with filters (shareable URLs)
- [ ] Event card shows utilization progress bar
- [ ] Event detail page shows full event info
- [ ] Guest sees "Login to Register" button → redirects back after login
- [ ] Authenticated user can register with one click
- [ ] Already-registered user sees badge + cancel option
- [ ] Full event shows disabled button
- [ ] Cancel shows confirmation modal
- [ ] 404 page renders for unknown routes
- [ ] Loading skeletons shown during data fetch
- [ ] Error state with retry button on API failure
- [ ] Empty state when no events match filters
