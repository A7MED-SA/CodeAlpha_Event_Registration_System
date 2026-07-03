# Spec 014 — Admin Pages

**Phase:** Frontend — Admin & Polish
**Estimated:** 2 days
**Dependencies:** Spec 008, Spec 009, Spec 010, Spec 011, Spec 013

---

## Objective

Build admin-only pages: system-wide analytics overview and email template management (CRUD with preview).

---

## Tasks

### 1. SystemAnalyticsPage `/admin/system`

**Route:** `/admin/system`

**Data Fetching:**
- `useQuery` — `GET /api/v1/analytics/admin/system` with 60s polling

```typescript
// Extend useAnalytics.ts
export function useSystemAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'system'],
    queryFn: () => getSystemAnalytics(),
    refetchInterval: 60_000,
  })
}
```

**Component Tree:**
```
AppLayout
└── SystemAnalyticsPage
    ├── PageTitle: "System Overview"
    ├── LastUpdated: timestamp + "Refresh" button (manual refetch)
    ├── KPIGrid (4 cards, 2x2 grid)
    │   ├── Total Users (icon: users)
    │   │   └── number + "registered users"
    │   ├── Total Events (icon: calendar)
    │   │   └── number + "events created"
    │   ├── Total Registrations (icon: clipboard)
    │   │   └── number + "registrations"
    │   └── Email Delivery Rate (icon: mail)
    │       └── percentage + bar (green >98%, yellow >95%, red <95%)
    ├── RegistrationsTrendChart
    │   └── Recharts BarChart — monthly registrations
    │       X-axis: month (Jan, Feb, ...)
    │       Y-axis: count
    │       Bars: blue
    └── EmailStatsCard
        ├── Total Sent
        ├── Total Failed
        ├── Delivery Rate (with color indicator)
        └── Mini bar chart comparing sent vs failed
```

**KPI Card Variant:**
```typescript
interface KPICardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: { direction: 'up' | 'down'; value: string }
  color?: 'primary' | 'success' | 'warning' | 'danger'
}
```

### 2. EmailTemplatesPage `/admin/email-templates`

**Route:** `/admin/email-templates`

**Data Fetching:**
- `useQuery` — `GET /api/v1/admin/email-templates`
- Mutations for create, update, delete

```typescript
// Extend useNotifications.ts
export function useEmailTemplates() {
  return useQuery({
    queryKey: ['email-templates'],
    queryFn: () => getEmailTemplates(),
  })
}

export function useCreateEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createEmailTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updateEmailTemplate(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteEmailTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}
```

**Component Tree:**
```
AppLayout
└── EmailTemplatesPage
    ├── PageTitle: "Email Templates"
    ├── Description: "Customize automated email notifications"
    └── TemplateList
        ├── Loading: skeleton cards
        ├── Empty: "No templates yet"
        └── Data:
            └── TemplateCard[]
                ├── Template name (uppercase badge, e.g., "REGISTRATION_CONFIRMATION")
                ├── Subject preview (truncated, monospace)
                ├── Variable chips
                │   └── {{user_name}} {{event_title}} {{event_date}} ...
                ├── Last updated (relative time)
                └── Actions
                    ├── [Edit] → opens TemplateEditorModal
                    └── [Delete] → confirmation modal
    └── FloatingActionButton
        └── [Create Template] → opens empty TemplateEditorModal
```

**TemplateEditorModal:**
```
┌─────────────────────────────────────────────────┐
│  ✕  Edit Template: registration_confirmation    │
├─────────────────────────────────────────────────┤
│                                                 │
│  Template Name                                  │
│  ┌─────────────────────────────────────────┐    │
│  │ registration_confirmation               │    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  Subject                                        │
│  ┌─────────────────────────────────────────┐    │
│  │ Registration Confirmed: {{event_title}} │    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  Body                                           │
│  ┌─────────────────────────────────────────┐    │
│  │ Hello {{user_name}},                    │    │
│  │                                         │    │
│  │ Your registration for {{event_title}}   │    │
│  │ on {{event_date}} at {{event_location}} │    │
│  │ is confirmed.                           │    │
│  │                                         │    │
│  │ Registration ID: {{registration_id}}    │    │
│  │ Cancel: {{cancel_link}}                 │    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  Available Variables                            │
│  [user_name] [event_title] [event_date]         │
│  [event_location] [registration_id]             │
│  [cancel_link]                                  │
│                                                 │
│  ┌─────────────────────────────────────────┐    │
│  │         👁 Preview                       │    │
│  │  ┌─────────────────────────────────┐    │    │
│  │  │ Subject: Registration Confirmed:│    │    │
│  │  │ Tech Conference 2026            │    │    │
│  │  │                                 │    │    │
│  │  │ Hello John Doe,                 │    │    │
│  │  │ ...                             │    │    │
│  │  └─────────────────────────────────┘    │    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  [Delete]                     [Cancel] [Save]   │
└─────────────────────────────────────────────────┘
```

**Variable Insert Logic:**
```typescript
function insertVariable(field: 'subject' | 'body', variable: string) {
  const textarea = form.refs[field]
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const currentValue = form.getValues(field) || ''
  const newValue = currentValue.substring(0, start) + `{{${variable}}}` + currentValue.substring(end)
  form.setValue(field, newValue)
}
```

**Preview Logic:**
```typescript
function getPreview(subject: string, body: string, variables: string[]): { subject: string; body: string } {
  const sampleData: Record<string, string> = {
    user_name: 'John Doe',
    event_title: 'Tech Conference 2026',
    event_date: 'Aug 15, 2026 at 9:00 AM',
    event_location: 'Convention Center, NY',
    registration_id: 'REG-123456',
    cancel_link: 'https://example.com/cancel/123',
  }

  const replaceVars = (text: string) =>
    text.replace(/\{\{(\w+)\}\}/g, (_, key) => sampleData[key] || `{{${key}}}`)

  return {
    subject: replaceVars(subject),
    body: replaceVars(body),
  }
}
```

**Delete Confirmation:**
```typescript
function handleDelete(template: EmailTemplate) {
  setConfirmDelete(template)
  // Modal: "Are you sure you want to delete the template '{name}'?"
  // "This action cannot be undone."
  // [Cancel] [Delete]
}
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/pages/admin/SystemAnalyticsPage.tsx` | System-wide metrics |
| `src/pages/admin/EmailTemplatesPage.tsx` | Template CRUD with editor |

---

## Acceptance Criteria

- [ ] System analytics shows all 4 KPI cards with live data
- [ ] Monthly registrations chart renders correctly
- [ ] Email stats show delivery rate with color coding
- [ ] Manual refresh button refetches data
- [ ] Template list shows all saved templates
- [ ] Template editor modal opens with pre-populated data
- [ ] Variable chips are clickable → insert at cursor position
- [ ] Preview pane renders template with sample data
- [ ] Save creates or updates template
- [ ] Delete shows confirmation modal
- [ ] Unsaved changes prompt confirmation before closing modal
- [ ] Non-ADMIN gets redirected (handled by ProtectedRoute)
- [ ] All pages handle loading, error, and empty states
