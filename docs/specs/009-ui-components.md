# Spec 009 — UI Components Library

**Phase:** Frontend — Foundation
**Estimated:** 2 days
**Dependencies:** Spec 007

---

## Objective

Build a reusable UI component library to ensure visual consistency across all pages. Each component supports multiple variants, sizes, states (loading, error, disabled, empty), and is fully typed.

---

## Tasks

### 1. Button

```typescript
// src/components/ui/Button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: React.ReactNode
}
```

| Variant | Usage | Styles |
|---------|-------|--------|
| `primary` | Main CTA, submit forms | bg-primary-600 text-white, hover:bg-primary-700 |
| `secondary` | Secondary actions | bg-gray-100 text-gray-900, hover:bg-gray-200 |
| `outline` | Cancel, "View details" | border border-gray-300, hover:bg-gray-50 |
| `ghost` | Table actions, icon buttons | hover:bg-gray-100, text-gray-600 |
| `danger` | Delete, destructive actions | bg-red-600 text-white, hover:bg-red-700 |

**States:** default, hover, active, disabled, loading (shows spinner + disables click), with icon (icon left + text).

```
[Spinner] Loading...   (loading state)
[Icon] Edit            (with icon)
Cancel                 (outline variant)
```

### 2. Input

```typescript
// src/components/ui/Input.tsx
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  icon?: React.ReactNode
}
```

**Layout:**
```
label (if provided)
[icon] [input]
error message (if error)
helper text (if no error)
```

**States:** default (border-gray-300), focus (border-primary-500 + ring), error (border-red-500 + red message), disabled (bg-gray-100).

### 3. Card

```typescript
// src/components/ui/Card.tsx
interface CardProps {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  hoverable?: boolean
  onClick?: () => void
  children: React.ReactNode
  className?: string
}
```

**Variants:**
- Default: white bg, border, rounded-xl, shadow-sm
- Hoverable: adds `hover:shadow-md cursor-pointer transition-shadow`

Used by: EventCard, DashboardSummary KPIs, TemplateCard, etc.

### 4. Badge

```typescript
// src/components/ui/Badge.tsx
interface BadgeProps {
  variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  size?: 'sm' | 'md'
  children: React.ReactNode
}
```

**Color Map:**
| Variant | Background | Text | Used For |
|---------|-----------|------|----------|
| `success` | bg-green-100 | text-green-700 | CONFIRMED, SENT |
| `warning` | bg-yellow-100 | text-yellow-700 | QUEUED, at capacity |
| `danger` | bg-red-100 | text-red-700 | CANCELLED, FAILED |
| `info` | bg-blue-100 | text-blue-700 | ORGANIZER role |
| `neutral` | bg-gray-100 | text-gray-700 | ATTENDEE role |

### 5. Modal

```typescript
// src/components/ui/Modal.tsx
interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  size?: 'sm' | 'md' | 'lg'
  children: React.ReactNode
  footer?: React.ReactNode
}
```

**Behavior:**
- Overlay with `bg-black/50` backdrop
- Click overlay → close
- ESC key → close
- Focus trap (Tab cycles within modal)
- Body scroll lock (`overflow: hidden` on body)
- Animate: fade in overlay + scale up content

**Sizes:**
- sm: max-w-md (confirmations)
- md: max-w-lg (forms)
- lg: max-w-2xl (template editor)

### 6. Table

```typescript
// src/components/ui/Table.tsx
interface Column<T> {
  key: string
  header: string
  render?: (item: T) => React.ReactNode
  sortable?: boolean
}

interface TableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  onSort?: (key: string) => void
  sortColumn?: string
  sortOrder?: 'asc' | 'desc'
  emptyMessage?: string
}
```

**Features:**
- Sortable column headers (click to toggle asc/desc, show arrow indicator)
- Loading state: 5 skeleton rows with shimmer animation
- Empty state: centered empty message (falls back to EmptyState component)
- Striped rows (optional: `even:bg-gray-50`)

### 7. Pagination

```typescript
// src/components/ui/Pagination.tsx
interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}
```

**Render:**
```
< Prev | 1 ... 3 4 5 ... 10 | Next >
```

- First/last page buttons always visible (1 and totalPages)
- Ellipsis (...) for gaps
- Current page highlighted with primary color
- Prev/Next disabled at boundaries

### 8. Tabs

```typescript
// src/components/ui/Tabs.tsx
interface Tab {
  id: string
  label: string
  count?: number
}

interface TabsProps {
  tabs: Tab[]
  activeTab: string
  onChange: (tabId: string) => void
}
```

**Render:** Horizontal tab bar with underline indicator. Active tab has primary color underline + font-semibold. Optional count badge.

### 9. Spinner

```typescript
// src/components/ui/Spinner.tsx
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}
```

CSS-only spinner using `animate-spin` with a circular SVG. Sizes: sm (w-4), md (w-6), lg (w-10).

### 10. EmptyState

```typescript
// src/components/ui/EmptyState.tsx
interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
}
```

**Layout:**
```
      [icon]
      title
   description
  [action button]
```

Centered in container, muted colors. Used across all list pages.

---

## Component Dependency Graph

```
                Spinner
                   │
     ┌─────────────┼────────────┐
     │             │            │
   Button        Input        Badge
     │             │            │
     └──────┬──────┘            │
            │                   │
          Modal               Card
            │                  │
            ├──────────────────┤
            │                  │
      EmptyState            Table
                             │
                       Pagination
                       
Tabs (standalone, no deps)
```

---

## Implementation Pattern

Every component follows the same structure:

```typescript
// 1. Import React + cn utility
import { cn } from '../../utils/cn'

// 2. Define props interface
interface ButtonProps { ... }

// 3. Default variants map
const variants = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700',
  outline: 'border border-gray-300 hover:bg-gray-50',
  // ...
}

// 4. Component with forwardRef (for form inputs)
export default function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors',
        'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner size="sm" className="mr-2" />}
      {children}
    </button>
  )
}
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/components/ui/Button.tsx` | Button with 5 variants, 3 sizes, loading state |
| `src/components/ui/Input.tsx` | Input with label, error, icon, helper text |
| `src/components/ui/Card.tsx` | Card container with padding and hover variants |
| `src/components/ui/Badge.tsx` | Status badge with 5 color variants |
| `src/components/ui/Modal.tsx` | Modal with overlay, focus trap, ESC close |
| `src/components/ui/Table.tsx` | Data table with sort, loading, empty states |
| `src/components/ui/Pagination.tsx` | Pagination with ellipsis |
| `src/components/ui/Tabs.tsx` | Tab bar with underline indicator |
| `src/components/ui/Spinner.tsx` | SVG spinner |
| `src/components/ui/EmptyState.tsx` | Empty state with icon + action |

---

## Acceptance Criteria

- [ ] All components render correctly in all variants
- [ ] All components handle their states (loading, disabled, error, empty)
- [ ] Components are fully typed — no implicit `any`
- [ ] Modal traps focus, closes on ESC + overlay click, locks body scroll
- [ ] Table shows skeleton rows during loading
- [ ] Pagination handles edge cases (1 page, 0 pages)
- [ ] Badge colors match status semantics (green=success, red=danger, etc.)
- [ ] `cn()` utility resolves Tailwind conflicts correctly
- [ ] All components accept `className` for custom styling
