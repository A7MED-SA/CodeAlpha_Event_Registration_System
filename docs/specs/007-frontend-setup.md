# Spec 007 — Frontend Project Setup

**Phase:** Frontend — Foundation
**Estimated:** 1 day
**Dependencies:** None (can run in parallel with backend)

---

## Objective

Initialize the React + TypeScript + Vite project, install all dependencies, configure Tailwind CSS, set up the project structure, routing skeleton, and layout components.

---

## Tasks

### 1. Initialize Vite Project

```bash
npm create vite@latest event-registration-frontend -- --template react-ts
cd event-registration-frontend
```

### 2. Install Dependencies

```bash
# Routing
npm install react-router-dom

# HTTP client
npm install axios

# Server state management
npm install @tanstack/react-query

# Forms + validation
npm install react-hook-form @hookform/resolvers zod

# Styling
npm install -D tailwindcss @tailwindcss/vite

# Date handling
npm install date-fns

# Charts
npm install recharts

# Utilities
npm install clsx tailwind-merge
npm install -D @types/node

# Linting
npm install -D eslint eslint-plugin-react-hooks
```

### 3. Configure Tailwind CSS

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': '/src' },
  },
})
```

```css
/* src/index.css */
@import "tailwindcss";

@theme {
  --color-primary-50: #eff6ff;
  --color-primary-100: #dbeafe;
  --color-primary-200: #bfdbfe;
  --color-primary-500: #3b82f6;
  --color-primary-600: #2563eb;
  --color-primary-700: #1d4ed8;
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-danger: #ef4444;
  --color-info: #06b6d4;
}
```

### 4. Create Project Structure

```
src/
├── main.tsx
├── App.tsx
├── index.css
├── vite-env.d.ts
├── routes/
│   └── index.tsx
├── pages/
│   ├── public/
│   │   ├── LandingPage.tsx
│   │   ├── EventDetailPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── NotFoundPage.tsx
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
│   ├── layout/
│   │   ├── AppLayout.tsx
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   └── Sidebar.tsx
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Modal.tsx
│   │   ├── Table.tsx
│   │   ├── Pagination.tsx
│   │   ├── Tabs.tsx
│   │   ├── Spinner.tsx
│   │   └── EmptyState.tsx
│   ├── events/
│   │   ├── EventCard.tsx
│   │   ├── EventForm.tsx
│   │   └── EventFilters.tsx
│   ├── auth/
│   │   └── AuthForm.tsx
│   └── analytics/
│       ├── DashboardSummary.tsx
│       ├── RegistrationTrendsChart.tsx
│       └── DemographicsPie.tsx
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

Create all empty placeholder files with `export {}` to avoid TS errors, then implement progressively across specs.

### 5. App Entry Point

```typescript
// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './contexts/AuthContext'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>
)
```

### 6. App with Router Skeleton

```typescript
// src/App.tsx
import AppRoutes from './routes'

export default function App() {
  return <AppRoutes />
}
```

```typescript
// src/routes/index.tsx
import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'
import ProtectedRoute from './ProtectedRoute'

// Lazy-loaded pages
import { lazy, Suspense } from 'react'
import Spinner from '../components/ui/Spinner'

const LandingPage = lazy(() => import('../pages/public/LandingPage'))
const EventDetailPage = lazy(() => import('../pages/public/EventDetailPage'))
const LoginPage = lazy(() => import('../pages/public/LoginPage'))
const RegisterPage = lazy(() => import('../pages/public/RegisterPage'))
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'))
const DashboardPage = lazy(() => import('../pages/user/DashboardPage'))
const ProfilePage = lazy(() => import('../pages/user/ProfilePage'))
const NotificationsPage = lazy(() => import('../pages/user/NotificationsPage'))
const MyEventsPage = lazy(() => import('../pages/organizer/MyEventsPage'))
const CreateEventPage = lazy(() => import('../pages/organizer/CreateEventPage'))
const EditEventPage = lazy(() => import('../pages/organizer/EditEventPage'))
const EventAnalyticsPage = lazy(() => import('../pages/organizer/EventAnalyticsPage'))
const EventRegistrationsPage = lazy(() => import('../pages/organizer/EventRegistrationsPage'))
const SystemAnalyticsPage = lazy(() => import('../pages/admin/SystemAnalyticsPage'))
const EmailTemplatesPage = lazy(() => import('../pages/admin/EmailTemplatesPage'))

function LazyPage(Component: React.LazyExoticComponent<any>) {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><Spinner size="lg" /></div>}>
      <Component />
    </Suspense>
  )
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public */}
        <Route path="/" element={LazyPage(LandingPage)} />
        <Route path="/events/:id" element={LazyPage(EventDetailPage)} />
        <Route path="/login" element={LazyPage(LoginPage)} />
        <Route path="/register" element={LazyPage(RegisterPage)} />

        {/* Authenticated */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={LazyPage(DashboardPage)} />
          <Route path="/profile" element={LazyPage(ProfilePage)} />
          <Route path="/notifications" element={LazyPage(NotificationsPage)} />
        </Route>

        {/* Organizer */}
        <Route element={<ProtectedRoute roles={['ORGANIZER','ADMIN']} />}>
          <Route path="/organizer/events" element={LazyPage(MyEventsPage)} />
          <Route path="/organizer/events/new" element={LazyPage(CreateEventPage)} />
          <Route path="/organizer/events/:id/edit" element={LazyPage(EditEventPage)} />
          <Route path="/organizer/events/:id/analytics" element={LazyPage(EventAnalyticsPage)} />
          <Route path="/organizer/events/:id/registrations" element={LazyPage(EventRegistrationsPage)} />
        </Route>

        {/* Admin */}
        <Route element={<ProtectedRoute roles={['ADMIN']} />}>
          <Route path="/admin/system" element={LazyPage(SystemAnalyticsPage)} />
          <Route path="/admin/email-templates" element={LazyPage(EmailTemplatesPage)} />
        </Route>

        <Route path="*" element={LazyPage(NotFoundPage)} />
      </Route>
    </Routes>
  )
}
```

### 7. Layout Components

#### AppLayout

```typescript
// components/layout/AppLayout.tsx
import { Outlet } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-6">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
```

#### Header

```typescript
// components/layout/Header.tsx
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth()

  return (
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-primary-600">
          EventHub
        </Link>

        <nav className="flex items-center gap-6">
          <Link to="/" className="hover:text-primary-600">Events</Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/notifications">Notifications</Link>
              <div className="relative group">
                <button className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm">
                    {user?.name.charAt(0)}
                  </span>
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-lg hidden group-hover:block">
                  <Link to="/profile" className="block px-4 py-2 hover:bg-gray-50">Profile</Link>
                  {user?.role === 'ORGANIZER' && (
                    <Link to="/organizer/events" className="block px-4 py-2 hover:bg-gray-50">My Events</Link>
                  )}
                  {user?.role === 'ADMIN' && (
                    <>
                      <Link to="/admin/system" className="block px-4 py-2 hover:bg-gray-50">System Overview</Link>
                      <Link to="/admin/email-templates" className="block px-4 py-2 hover:bg-gray-50">Email Templates</Link>
                    </>
                  )}
                  <hr />
                  <button onClick={logout} className="block w-full text-left px-4 py-2 text-red-600 hover:bg-gray-50">
                    Logout
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="hover:text-primary-600">Login</Link>
              <Link to="/register" className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
```

#### Footer

```typescript
// components/layout/Footer.tsx
export default function Footer() {
  return (
    <footer className="border-t bg-gray-50 py-8">
      <div className="container mx-auto px-4 text-center text-gray-500 text-sm">
        &copy; {new Date().getFullYear()} EventHub. All rights reserved.
      </div>
    </footer>
  )
}
```

### 8. Environment Configuration

```env
# .env
VITE_API_URL=http://localhost:3000/api/v1
```

```typescript
// src/utils/constants.ts
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
} as const
```

### 9. Utils

```typescript
// src/utils/cn.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

```typescript
// src/utils/formatDate.ts
import { format, formatDistanceToNow } from 'date-fns'

export function formatEventDate(date: string) {
  return format(new Date(date), 'MMM d, yyyy · h:mm a')
}

export function formatRelative(date: string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}
```

### 10. package.json Scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  }
}
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `vite.config.ts` | Vite + React + Tailwind + alias config |
| `tsconfig.json` | TypeScript config — strict, paths alias `@/` |
| `tailwind.config.ts` | Theme extensions (colors, fonts) |
| `.env` | API URL environment variable |
| `src/main.tsx` | Entry — BrowserRouter, QueryClient, AuthProvider |
| `src/App.tsx` | Root component |
| `src/index.css` | Tailwind imports + custom theme |
| `src/routes/index.tsx` | All routes + lazy loading |
| `src/routes/ProtectedRoute.tsx` | Auth guard (placeholder, impl in Spec 010) |
| `src/components/layout/AppLayout.tsx` | Header + main + footer shell |
| `src/components/layout/Header.tsx` | Nav + auth buttons + user menu |
| `src/components/layout/Footer.tsx` | Simple footer |
| `src/utils/cn.ts` | Tailwind class merge utility |
| `src/utils/formatDate.ts` | Date formatting helpers |
| `src/utils/constants.ts` | API_URL, pagination defaults |

---

## Acceptance Criteria

- [ ] `npm run dev` starts successfully on localhost:5173
- [ ] Tailwind classes render correctly (test with a styled element)
- [ ] All routes defined and return placeholder content
- [ ] Header shows Login/Register for guests, user menu for authenticated
- [ ] Layout is responsive (mobile hamburger planned, desktop nav visible)
- [ ] Lazy loading works (pages load on demand)
- [ ] `npm run build` completes without errors
