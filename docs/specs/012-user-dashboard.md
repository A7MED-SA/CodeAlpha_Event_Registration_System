# Spec 012 — User Dashboard Pages

**Phase:** Frontend — Features
**Estimated:** 2 days
**Dependencies:** Spec 008, Spec 009, Spec 010, Spec 011

---

## Objective

Build the authenticated user pages: dashboard (my registrations), profile editing, and notification history.

---

## Tasks

### 1. TanStack Query Hooks

```typescript
// src/hooks/useRegistrations.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as registrationsApi from '../api/registrations'

export function useMyRegistrations(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: ['registrations', params],
    queryFn: () => registrationsApi.getMyRegistrations(params),
    keepPreviousData: true,
  })
}

export function useCancelRegistration() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => registrationsApi.cancelRegistration(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations'] })
    },
  })
}
```

```typescript
// src/hooks/useNotifications.ts
import { useQuery } from '@tanstack/react-query'
import * as notificationsApi from '../api/notifications'

export function useNotifications(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: ['notifications', params],
    queryFn: () => notificationsApi.getNotifications(params),
    keepPreviousData: true,
  })
}
```

### 2. DashboardPage `/dashboard`

**Route:** `/dashboard`

**Data Fetching:**
- `useMyRegistrations({ page, limit, status })` — user's registrations
- Refetch on cancel

**Component Tree:**
```
AppLayout
└── DashboardPage
    ├── PageHeader
    │   ├── Title: "My Events"
    │   └── Subtitle: "Manage your event registrations"
    ├── Tabs
    │   ├── [All] [Confirmed] [Cancelled]
    │   └── onChange → update status filter, reset to page 1
    └── RegistrationList
        ├── Loading: 5 x RegistrationCardSkeleton
        ├── Empty: <EmptyState
        │     title="No registrations yet"
        │     description="Browse events and register to get started"
        │     action={{ label: "Browse Events", onClick: () => navigate('/') }}
        │   />
        └── Data:
            └── RegistrationCard[]
                ├── EventTitle (link to /events/:id)
                ├── EventDate + Location
                ├── StatusBadge (CONFIRMED=green, CANCELLED=red)
                ├── Registered Date (relative: "2 days ago")
                └── Actions
                    ├── CONFIRMED: "Cancel" button → confirmation modal
                    └── CANCELLED: "Re-register" link (if event not full + in future)
            └── Pagination
```

**RegistrationCard Component:**
```typescript
interface RegistrationCardProps {
  registration: Registration
  onCancel: (id: string) => void
  isCancelling: boolean
}
```

```
┌──────────────────────────────────────────────────┐
│  Tech Conference 2026            [CONFIRMED]     │
│  Aug 15, 2026 · Convention Center, NY            │
│  Registered 2 days ago                           │
│                                                  │
│  [View Event]  [Cancel Registration]             │
└──────────────────────────────────────────────────┘
```

**Cancel Flow:**
1. User clicks "Cancel Registration"
2. Modal opens: "Are you sure you want to cancel your registration for Tech Conference 2026?"
3. User confirms → `cancelRegistration.mutate(id)`
4. On success → toast "Registration cancelled", list refreshes
5. Card status changes to CANCELLED

### 3. ProfilePage `/profile`

**Route:** `/profile`

**Data Fetching:**
- `useQuery` — profile data (passed through AuthContext or direct API call)

**Component Tree:**
```
AppLayout
└── ProfilePage
    ├── PageTitle: "My Profile"
    └── ProfileCard (Card padding="lg")
        ├── Avatar (circle, initials, bg-primary-100 text-primary-700)
        │   └── {user.name.charAt(0).toUpperCase()}
        ├── Name
        ├── Email
        ├── RoleBadge
        └── Member since {formatDate(user.createdAt)}
    └── EditForm (Card padding="lg")
        ├── SectionTitle: "Edit Profile"
        ├── NameInput
        ├── NewPasswordInput (optional)
        │   └── Helper: "Leave blank to keep current password"
        ├── ConfirmPasswordInput
        └── SaveButton
            ├── Default: "Save Changes"
            └── Loading: spinner + "Saving..."
```

**Profile Mutation:**
```typescript
function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)

  const mutation = useMutation({
    mutationFn: (data: { name?: string; password?: string }) => updateProfile(data),
    onSuccess: (updatedUser) => {
      updateUser(updatedUser)
      toast.success('Profile updated successfully')
      setIsEditing(false)
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || 'Failed to update profile')
    },
  })
}
```

### 4. NotificationsPage `/notifications`

**Route:** `/notifications`

**Data Fetching:**
- `useNotifications({ page, status })` — paginated notifications

**Component Tree:**
```
AppLayout
└── NotificationsPage
    ├── PageTitle: "Notifications"
    ├── StatusTabs [All, Sent, Failed]
    └── NotificationList
        ├── Loading: NotificationCardSkeleton
        ├── Empty: <EmptyState title="No notifications" />
        └── Data:
            └── NotificationCard[]
                ├── Subject line
                ├── StatusIcon: ✓ (SENT) / ✗ (FAILED) / ⏳ (QUEUED)
                ├── Relative time: "2 hours ago"
                ├── Event name (if associated)
                └── Expandable section (toggle)
                    ├── Full email body
                    └── "View Event" link
```

**NotificationCard Component:**
```typescript
interface NotificationCardProps {
  notification: Notification
}

export default function NotificationCard({ notification }: NotificationCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card padding="md" className="cursor-pointer" onClick={() => setExpanded(!expanded)}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <StatusIcon status={notification.status} />
          <div>
            <p className="font-medium">{notification.subject}</p>
            <p className="text-sm text-gray-500">{formatRelative(notification.createdAt)}</p>
          </div>
        </div>
        <ChevronDownIcon className={cn('transition-transform', expanded && 'rotate-180')} />
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t">
          <p className="text-gray-700 whitespace-pre-wrap">{notification.body}</p>
          {notification.event && (
            <Link to={`/events/${notification.eventId}`} className="text-primary-600 text-sm mt-2 inline-block">
              View Event →
            </Link>
          )}
        </div>
      )}
    </Card>
  )
}
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/hooks/useRegistrations.ts` | TanStack Query hooks for registrations |
| `src/hooks/useNotifications.ts` | TanStack Query hooks for notifications |
| `src/pages/user/DashboardPage.tsx` | My registrations with tabs + cancel |
| `src/pages/user/ProfilePage.tsx` | View/edit profile |
| `src/pages/user/NotificationsPage.tsx` | Notification history with expand |

---

## Acceptance Criteria

- [ ] Dashboard shows paginated registration list
- [ ] Tabs filter by status (All / Confirmed / Cancelled)
- [ ] Cancel registration shows confirmation modal
- [ ] Cancel updates list immediately (optimistic or invalidation)
- [ ] Empty state shows when no registrations
- [ ] Profile page loads current user data
- [ ] Profile update works (name + optional password)
- [ ] Password left blank does not change password
- [ ] Profile update reflects in header avatar immediately
- [ ] Notifications page lists all emails sent to user
- [ ] Notification card expands to show full body
- [ ] Status icons are color-coded
- [ ] All pages handle loading, error, and empty states
