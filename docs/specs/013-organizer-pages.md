# Spec 013 — Organizer Pages

**Phase:** Frontend — Features
**Estimated:** 3 days
**Dependencies:** Spec 008, Spec 009, Spec 010, Spec 011

---

## Objective

Build organizer-only pages: event management (list, create, edit), event analytics dashboard with charts, and attendee registrations list.

---

## Tasks

### 1. TanStack Query Hooks

```typescript
// src/hooks/useAnalytics.ts
import { useQuery, useMutation } from '@tanstack/react-query'
import * as analyticsApi from '../api/analytics'

export function useEventDashboard(eventId: string) {
  return useQuery({
    queryKey: ['analytics', 'dashboard', eventId],
    queryFn: () => analyticsApi.getEventDashboard(eventId),
    enabled: !!eventId,
    refetchInterval: 30_000, // poll every 30s for live feel
  })
}

export function useEventTrends(eventId: string, params?: { period?: string; from?: string; to?: string }) {
  return useQuery({
    queryKey: ['analytics', 'trends', eventId, params],
    queryFn: () => analyticsApi.getEventTrends(eventId, params),
    enabled: !!eventId,
  })
}

export function useExportReport(eventId: string) {
  return useMutation({
    mutationFn: (data: { report_type: string; format: string; filters?: any }) =>
      analyticsApi.exportReport(eventId, data),
  })
}
```

### 2. MyEventsPage `/organizer/events`

**Route:** `/organizer/events`

**Data Fetching:**
- `useEvents({ organizerId: 'me', page, search })` — reuse existing hook with params

**Component Tree:**
```
AppLayout
└── MyEventsPage
    ├── PageHeader
    │   ├── Title: "My Events"
    │   └── Button: "Create Event" → /organizer/events/new
    ├── SearchInput (debounced)
    └── DataTable
        ├── Loading: skeleton rows
        ├── Empty: <EmptyState title="No events yet" action="Create Your First Event" />
        └── Data:
            Columns: Title, Date, Registrations, Status, Actions
            Actions dropdown:
            ├── Edit → /organizer/events/:id/edit
            ├── Analytics → /organizer/events/:id/analytics
            ├── Registrations → /organizer/events/:id/registrations
            └── Delete → confirmation modal
        └── Pagination
```

**Delete Flow:**
```typescript
const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteEvent(id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['events'] })
    toast.success('Event deleted')
  },
})
// Confirmation modal before calling deleteMutation.mutate(id)
```

### 3. CreateEventPage `/organizer/events/new`

**Route:** `/organizer/events/new`

**Component Tree:**
```
AppLayout
└── CreateEventPage
    ├── PageTitle: "Create Event"
    ├── Breadcrumb: My Events > Create Event
    └── EventForm (mode="create")
        ├── TitleInput (required)
        ├── DescriptionTextarea (optional, 4 rows)
        ├── DateTimeInput (type="datetime-local", min=now)
        ├── LocationInput (required)
        ├── CapacityInput (type="number", min=1)
        └── FormActions
            ├── [Cancel] → /organizer/events
            └── [Create Event] → primary button, loading state
```

**EventForm Component (shared between create + edit):**
```typescript
// src/components/events/EventForm.tsx
interface EventFormProps {
  mode: 'create' | 'edit'
  defaultValues?: CreateEventInput
  onSubmit: (data: CreateEventInput) => void
  isSubmitting: boolean
}

export default function EventForm({ mode, defaultValues, onSubmit, isSubmitting }: EventFormProps) {
  const form = useForm({
    resolver: zodResolver(createEventSchema),
    defaultValues: defaultValues ?? {
      title: '', description: '', date: '', location: '', capacity: undefined,
    },
  })

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <InputField label="Event Title" error={form.formState.errors.title?.message}
        placeholder="Enter event title" {...form.register('title')} />

      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea className="w-full border rounded-lg p-3 min-h-[120px]"
          placeholder="Describe your event..." {...form.register('description')} />
        {form.formState.errors.description && (
          <p className="text-red-500 text-sm mt-1">{form.formState.errors.description.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <InputField label="Date & Time" type="datetime-local"
          error={form.formState.errors.date?.message} {...form.register('date')} />
        <InputField label="Location" placeholder="Event venue"
          error={form.formState.errors.location?.message} {...form.register('location')} />
      </div>

      <InputField label="Capacity" type="number" placeholder="Number of spots"
        error={form.formState.errors.capacity?.message} {...form.register('capacity', { valueAsNumber: true })} />

      <div className="flex gap-3 pt-4">
        <Button type="button" variant="outline" onClick={() => navigate('/organizer/events')}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {mode === 'create' ? 'Create Event' : 'Save Changes'}
        </Button>
      </div>
    </form>
  )
}
```

### 4. EditEventPage `/organizer/events/:id/edit`

**Route:** `/organizer/events/:id/edit`

**Data Fetching:**
- `useEvent(id)` — load existing event data

**Pre-populate Form:**
```typescript
function EditEventPage() {
  const { id } = useParams()
  const { data: event, isLoading } = useEvent(id!)
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (data: CreateEventInput) => updateEvent(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      toast.success('Event updated')
      navigate('/organizer/events')
    },
  })

  if (isLoading) return <Spinner />
  if (!event) return <Navigate to="/404" />

  return (
    <CreateEventPage>
      <EventForm
        mode="edit"
        defaultValues={{
          title: event.title,
          description: event.description,
          date: format(event.date, "yyyy-MM-dd'T'HH:mm"),
          location: event.location,
          capacity: event.capacity,
        }}
        onSubmit={(data) => mutation.mutate(data)}
        isSubmitting={mutation.isPending}
      />
    </CreateEventPage>
  )
}
```

### 5. EventAnalyticsPage `/organizer/events/:id/analytics`

**Route:** `/organizer/events/:id/analytics`

**Data Fetching:**
- `useEventDashboard(id)` — KPI summary (polls every 30s)
- `useEventTrends(id, { period })` — trend data

**Component Tree:**
```
AppLayout
└── EventAnalyticsPage
    ├── Loading: AnalyticsSkeleton
    ├── Error: ErrorState
    └── Data:
        ├── PageHeader
        │   ├── Event Title
        │   └── "Back to Events" link
        ├── Last Updated: timestamp
        ├── DashboardSummary
        │   ├── KPICard: Total Registrations (number, icon: users)
        │   ├── KPICard: Capacity Utilization (% + progress bar, color-coded)
        │   ├── KPICard: Active Registrations (number, icon: check)
        │   └── KPICard: Cancelled (number, icon: x)
        ├── RegistrationTrendsChart
        │   ├── PeriodToggle [Daily | Weekly]
        │   ├── Recharts LineChart
        │   │   X-axis: date
        │   │   Y-axis: count
        │   │   Lines: registrations (blue), cancellations (red)
        │   │   Tooltip on hover
        │   └── DateRangePicker (from/to)
        └── ExportSection
            ├── Card title: "Export Reports"
            ├── Export Form
            │   ├── Report Type: [Attendee List | Summary]
            │   ├── Format: [CSV | PDF]
            │   ├── Filters: Status filter, Date filter
            │   └── [Export] Button
            └── DownloadLink (appears when report is ready)
```

**DashboardSummary Component:**
```typescript
// src/components/analytics/DashboardSummary.tsx
interface DashboardSummaryProps {
  summary: EventDashboard['summary']
}

export default function DashboardSummary({ summary }: DashboardSummaryProps) {
  const utilizationColor = summary.utilization_percentage >= 90 ? 'text-red-600' 
    : summary.utilization_percentage >= 75 ? 'text-yellow-600' 
    : 'text-green-600'

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card padding="md">
        <p className="text-gray-500 text-sm">Total Registrations</p>
        <p className="text-3xl font-bold mt-1">{summary.total_registrations}</p>
      </Card>
      <Card padding="md">
        <p className="text-gray-500 text-sm">Capacity Utilization</p>
        <p className={`text-3xl font-bold mt-1 ${utilizationColor}`}>
          {summary.utilization_percentage}%
        </p>
        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
          <div className={`rounded-full h-2 transition-all ${
            summary.utilization_percentage >= 90 ? 'bg-red-500' 
            : summary.utilization_percentage >= 75 ? 'bg-yellow-500' 
            : 'bg-green-500'
          }`} style={{ width: `${summary.utilization_percentage}%` }} />
        </div>
      </Card>
      <Card padding="md">
        <p className="text-gray-500 text-sm">Active</p>
        <p className="text-3xl font-bold mt-1 text-green-600">{summary.current_active}</p>
      </Card>
      <Card padding="md">
        <p className="text-gray-500 text-sm">Cancelled</p>
        <p className="text-3xl font-bold mt-1 text-red-600">{summary.cancelled_registrations}</p>
      </Card>
    </div>
  )
}
```

**RegistrationTrendsChart Component:**
```typescript
// src/components/analytics/RegistrationTrendsChart.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface TrendsChartProps {
  data: TrendPoint[]
  period: 'daily' | 'weekly'
}

export default function RegistrationTrendsChart({ data, period }: TrendsChartProps) {
  return (
    <Card padding="lg">
      <h3 className="font-semibold mb-4">Registration Trends</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Line type="monotone" dataKey="registrations" stroke="#3b82f6" strokeWidth={2}
            dot={{ r: 4 }} name="Registrations" />
          <Line type="monotone" dataKey="cancellations" stroke="#ef4444" strokeWidth={2}
            dot={{ r: 4 }} name="Cancellations" />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  )
}
```

**Export Flow:**
```typescript
function ExportSection({ eventId }: { eventId: string }) {
  const [reportId, setReportId] = useState<string | null>(null)
  const [polling, setPolling] = useState(false)

  const exportMutation = useExportReport(eventId)

  const handleExport = async (data: ExportReportInput) => {
    const result = await exportMutation.mutateAsync(data)
    setReportId(result.report_id)
    setPolling(true)
    // Poll every 5s until download is ready
  }

  // When reportId is set, poll download endpoint
  useEffect(() => {
    if (!reportId || !polling) return
    const interval = setInterval(async () => {
      try {
        const blob = await downloadReport(reportId)
        // Download file
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `report-${reportId}.csv`
        a.click()
        setPolling(false)
        clearInterval(interval)
      } catch {
        // Still generating, keep polling
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [reportId, polling])
}
```

### 6. EventRegistrationsPage `/organizer/events/:id/registrations`

**Route:** `/organizer/events/:id/registrations`

**Data Fetching:**
- `getEventRegistrations(id, { page, status })`

**Component Tree:**
```
AppLayout
└── EventRegistrationsPage
    ├── PageHeader
    │   ├── Event Title
    │   └── "Back to Events" link
    ├── StatusFilter [All, Confirmed, Cancelled]
    └── DataTable
        ├── Loading: skeleton rows
        ├── Empty: "No registrations yet"
        └── Data:
            Columns:
            ├── # (row number)
            ├── Name
            ├── Email
            ├── Status (Badge: CONFIRMED=success, CANCELLED=danger)
            └── Registered At (formatted date)
        └── Pagination
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/hooks/useAnalytics.ts` | TanStack Query hooks for analytics |
| `src/components/events/EventForm.tsx` | Shared create/edit form |
| `src/components/analytics/DashboardSummary.tsx` | KPI cards grid |
| `src/components/analytics/RegistrationTrendsChart.tsx` | Recharts line chart |
| `src/pages/organizer/MyEventsPage.tsx` | Organizer's event list |
| `src/pages/organizer/CreateEventPage.tsx` | Create event form |
| `src/pages/organizer/EditEventPage.tsx` | Edit event form (pre-populated) |
| `src/pages/organizer/EventAnalyticsPage.tsx` | Analytics dashboard |
| `src/pages/organizer/EventRegistrationsPage.tsx` | Attendee list table |

---

## Acceptance Criteria

- [ ] MyEventsPage lists organizer's events with search
- [ ] Create Event validates all fields with Zod
- [ ] Create Event rejects past dates on client side
- [ ] Edit Event pre-populates with current data
- [ ] Delete Event shows confirmation modal
- [ ] Analytics page shows 4 KPI cards with correct numbers
- [ ] Utilization bar is color-coded (green/yellow/red)
- [ ] Trends chart renders with daily/weekly toggle
- [ ] Trends data updates every 30s (polling)
- [ ] Export buttons trigger report generation
- [ ] Download link appears when report is ready
- [ ] Registrations page lists all attendees with status filter
- [ ] All pages handle loading, error, and empty states
- [ ] Non-owner ORGANIZER gets redirected (handled by backend 403)
