# Spec 010 — Authentication UI

**Phase:** Frontend — Features
**Estimated:** 2 days
**Dependencies:** Spec 007, Spec 008, Spec 009

---

## Objective

Implement full authentication flow: AuthContext, login/register pages, protected route guard, and user menu integration.

---

## Tasks

### 1. AuthContext

```typescript
// src/contexts/AuthContext.tsx
interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>
  register: (data: { name: string; email: string; password: string }) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
}
```

**Provider Logic:**

```
on mount:
  1. Check localStorage for accessToken
  2. If exists:
     a. Set isLoading = true
     b. call getProfile()
     c. On success → set user, isAuthenticated = true
     d. On 401 → clear localStorage, set user = null
     e. Set isLoading = false
  3. If no token:
     a. Set user = null, isAuthenticated = false, isLoading = false

login(email, password):
  1. Call login API
  2. Store accessToken + refreshToken in localStorage
  3. Set user + isAuthenticated

register(data):
  1. Call register API
  2. Store tokens
  3. Set user + isAuthenticated

logout():
  1. Clear localStorage (accessToken, refreshToken)
  2. Set user = null, isAuthenticated = false

updateUser(user):
  1. Update user state (used after profile edit)
```

### 2. useAuth Hook

```typescript
// src/hooks/useAuth.ts
import { useContext } from 'react'
import { AuthContext } from '../contexts/AuthContext'

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
```

### 3. ProtectedRoute

```typescript
// src/routes/ProtectedRoute.tsx
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Spinner from '../components/ui/Spinner'

interface ProtectedRouteProps {
  roles?: string[]
}

export default function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
```

### 4. LoginPage

**Route:** `/login`

**Component Tree:**
```
┌──────────────────────────┐
│   ┌──────────────────┐   │
│   │      Logo        │   │
│   │   "Welcome back" │   │
│   │                  │   │
│   │   Email Input    │   │
│   │   Password Input │   │
│   │                  │   │
│   │  [Login Button]  │   │
│   │                  │   │
│   │  Don't have an   │   │
│   │  account? Register│  │
│   └──────────────────┘   │
└──────────────────────────┘
```

**Logic:**
```typescript
function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as any)?.from?.pathname || '/dashboard'

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const mutation = useMutation({
    mutationFn: (data: LoginInput) => login(data.email, data.password),
    onSuccess: () => navigate(from, { replace: true }),
    onError: (error: any) => {
      const message = error.response?.data?.error?.message || 'Login failed. Please try again.'
      form.setError('root', { message })
    },
  })
}
```

**States:**
- Default: empty form
- Validation errors: inline per-field messages
- Submitting: button shows spinner, all inputs disabled
- Error: alert banner above form with error message
- Redirect on success: to `from` path or `/dashboard`

### 5. RegisterPage

**Route:** `/register`

**Component Tree:**
```
┌──────────────────────────┐
│   ┌──────────────────┐   │
│   │      Logo        │   │
│   │   "Create Account"│   │
│   │                  │   │
│   │   Name Input     │   │
│   │   Email Input    │   │
│   │   Password Input │   │
│   │   (strength bar) │   │
│   │   Confirm Input  │   │
│   │                  │   │
│   │  [Register Btn]  │   │
│   │                  │   │
│   │  Already have   │   │
│   │  an account? Login│  │
│   └──────────────────┘   │
└──────────────────────────┘
```

**Password Strength Indicator:**
```typescript
function getStrength(password: string): { label: string; color: string; width: string } {
  if (password.length === 0) return { label: '', color: '', width: '0%' }
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  const levels = [
    { label: 'Weak', color: 'bg-red-500', width: '25%' },
    { label: 'Fair', color: 'bg-orange-500', width: '50%' },
    { label: 'Good', color: 'bg-yellow-500', width: '75%' },
    { label: 'Strong', color: 'bg-green-500', width: '100%' },
  ]
  return levels[score - 1] || levels[0]
}
```

**Logic:** Same pattern as LoginPage — React Hook Form + Zod + mutation. On success, auto-login and redirect.

### 6. AuthForm Shared Component

```typescript
// src/components/auth/AuthForm.tsx
interface AuthFormProps {
  mode: 'login' | 'register'
  form: UseFormReturn<...>
  onSubmit: (data: any) => void
  serverError?: string
  isSubmitting: boolean
}
```

Shared form wrapper that renders:
- Input fields based on mode
- Submit button with loading state
- Server error alert
- Link to opposite mode

---

## Auth Flow Diagram

```
User visits /dashboard
         │
         ▼
  ProtectedRoute
         │
    ┌────┴────┐
    │         │
  Auth?     No Auth?
    │         │
    ▼         ▼
  Allow    Redirect to
  access    /login?redirect=/dashboard
                │
                ▼
          User logs in
                │
                ▼
          AuthContext stores token
                │
                ▼
          Navigate to /dashboard
```

```
Token expired → API returns 401
         │
         ▼
  Axios interceptor
         │
    ┌────┴────┐
    │         │
  Refresh   Refresh
  success   fails
    │         │
    ▼         ▼
  Retry    Clear storage
  request  Redirect /login
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/contexts/AuthContext.tsx` | Auth state provider + login/logout/register |
| `src/hooks/useAuth.ts` | Auth context consumer hook |
| `src/routes/ProtectedRoute.tsx` | Auth + role guard wrapper |
| `src/components/auth/AuthForm.tsx` | Shared form layout (login/register) |
| `src/pages/public/LoginPage.tsx` | Login page component |
| `src/pages/public/RegisterPage.tsx` | Register page with password strength |

---

## Acceptance Criteria

- [ ] AuthContext hydrates user from token on app mount
- [ ] Login form validates with Zod + shows inline errors
- [ ] Login mutation shows spinner, disables inputs during submission
- [ ] Login error displays as alert banner
- [ ] Successful login redirects to original destination
- [ ] Register form validates password strength + confirmation match
- [ ] Register auto-logs in on success
- [ ] ProtectedRoute redirects to /login when unauthenticated
- [ ] ProtectedRoute redirects to /dashboard when wrong role
- [ ] Token refresh works silently (user doesn't notice)
- [ ] Logout clears storage + redirects to /
- [ ] Profile menu shows correct links based on role
