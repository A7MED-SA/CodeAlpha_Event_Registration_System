# Spec 008 — API Layer & TypeScript Types

**Phase:** Frontend — Foundation
**Estimated:** 1 day
**Dependencies:** Spec 007

---

## Objective

Build the complete API communication layer: Axios client with auth interceptors, typed API functions for every endpoint, shared TypeScript types, and Zod schemas (mirroring backend validation).

---

## Tasks

### 1. Axios Client

```typescript
// src/api/client.ts
import axios from 'axios'
import { API_URL } from '../utils/constants'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

// Request interceptor — attach access token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — silent refresh on 401
let isRefreshing = false
let failedQueue: Array<{ resolve: Function; reject: Function }> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else prom.resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem('refreshToken')
      if (!refreshToken) {
        localStorage.clear()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken })
        localStorage.setItem('accessToken', data.accessToken)
        localStorage.setItem('refreshToken', data.refreshToken)
        processQueue(null, data.accessToken)
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.clear()
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api
```

### 2. TypeScript Types

```typescript
// src/types/index.ts

// ---- Enums ----
export enum Role {
  ATTENDEE = 'ATTENDEE',
  ORGANIZER = 'ORGANIZER',
  ADMIN = 'ADMIN',
}

export enum RegistrationStatus {
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
}

export enum NotificationStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

// ---- User ----
export interface User {
  id: string
  email: string
  name: string
  role: Role
  createdAt: string
}

// ---- Event ----
export interface Event {
  id: string
  title: string
  description?: string
  date: string
  location: string
  capacity: number
  registrationsCount?: number
  organizer?: { id: string; name: string }
  organizerId?: string
  createdAt: string
}

// ---- Registration ----
export interface Registration {
  id: string
  status: RegistrationStatus
  user?: Pick<User, 'id' | 'name' | 'email'>
  event?: Pick<Event, 'id' | 'title' | 'date' | 'location'>
  eventId: string
  userId: string
  createdAt: string
}

// ---- Notification ----
export interface Notification {
  id: string
  subject: string
  body?: string
  status: NotificationStatus
  sentAt?: string
  event?: { title: string }
  createdAt: string
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
  variables: string[]
  updatedAt: string
}

// ---- Analytics ----
export interface EventDashboard {
  event_id: string
  event_title: string
  summary: {
    total_registrations: number
    capacity: number
    utilization_percentage: number
    cancelled_registrations: number
    current_active: number
  }
  demographics: Record<string, any>
  last_updated: string
}

export interface TrendPoint {
  date: string
  registrations: number
  cancellations: number
}

export interface SystemAnalytics {
  total_users: number
  total_events: number
  total_registrations: number
  email_delivery_rate: number
  registrations_trend: Array<{ month: string; count: number }>
  email_stats: { total_sent: number; total_failed: number; delivery_rate: number }
  top_events: Array<{ title: string; registrations: number; capacity: number }>
  last_updated: string
}

// ---- API Response Wrappers ----
export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ApiError {
  error: {
    code: string
    message: string
  }
}

// ---- API Inputs ----
export interface EventListParams {
  page?: number
  limit?: number
  search?: string
  dateFrom?: string
  dateTo?: string
  sortBy?: 'date' | 'title' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export interface ExportPayload {
  report_type: 'attendee_list' | 'summary'
  format: 'csv' | 'pdf'
  filters?: {
    status?: string
    registered_after?: string
  }
}
```

### 3. Zod Schemas (Client-Side Validation)

```typescript
// src/schemas/auth.schema.ts
import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
```

```typescript
// src/schemas/event.schema.ts
import { z } from 'zod'

export const createEventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().max(2000).optional(),
  date: z.string().min(1, 'Date is required').refine(
    (val) => new Date(val) > new Date(),
    'Event date must be in the future'
  ),
  location: z.string().min(1, 'Location is required').max(300),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(100000),
})

export const updateEventSchema = createEventSchema.partial()

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
```

```typescript
// src/schemas/registration.schema.ts
import { z } from 'zod'

export const exportReportSchema = z.object({
  report_type: z.enum(['attendee_list', 'summary']),
  format: z.enum(['csv', 'pdf']),
  filters: z.object({
    status: z.string().optional(),
    registered_after: z.string().optional(),
  }).optional(),
})

export type ExportReportInput = z.infer<typeof exportReportSchema>
```

### 4. API Functions

```typescript
// src/api/auth.ts
import api from './client'
import type { User } from '../types'

interface AuthResponse {
  user: User
  accessToken: string
  refreshToken: string
}

export const login = (email: string, password: string) =>
  api.post<AuthResponse>('/auth/login', { email, password }).then(r => r.data)

export const register = (data: { name: string; email: string; password: string }) =>
  api.post<AuthResponse>('/auth/register', data).then(r => r.data)

export const refreshTokens = (refreshToken: string) =>
  api.post<{ accessToken: string; refreshToken: string }>('/auth/refresh', { refreshToken }).then(r => r.data)

export const getProfile = () =>
  api.get<User>('/users/me').then(r => r.data)

export const updateProfile = (data: { name?: string; password?: string }) =>
  api.patch<User>('/users/me', data).then(r => r.data)
```

```typescript
// src/api/events.ts
import api from './client'
import type { Event, PaginatedResponse, EventListParams } from '../types'

export const getEvents = (params?: EventListParams) =>
  api.get<PaginatedResponse<Event>>('/events', { params }).then(r => r.data)

export const getEvent = (id: string) =>
  api.get<Event>(`/events/${id}`).then(r => r.data)

export const createEvent = (data: { title: string; description?: string; date: string; location: string; capacity: number }) =>
  api.post<Event>('/events', data).then(r => r.data)

export const updateEvent = (id: string, data: Partial<{ title: string; description?: string; date: string; location: string; capacity: number }>) =>
  api.patch<Event>(`/events/${id}`, data).then(r => r.data)

export const deleteEvent = (id: string) =>
  api.delete(`/events/${id}`)

export const getEventRegistrations = (id: string, params?: { page?: number; limit?: number; status?: string }) =>
  api.get<PaginatedResponse<any>>(`/events/${id}/registrations`, { params }).then(r => r.data)
```

```typescript
// src/api/registrations.ts
import api from './client'
import type { Registration, PaginatedResponse } from '../types'

export const registerForEvent = (eventId: string) =>
  api.post<Registration>(`/events/${eventId}/register`).then(r => r.data)

export const getMyRegistrations = (params?: { page?: number; limit?: number; status?: string }) =>
  api.get<PaginatedResponse<Registration>>('/registrations', { params }).then(r => r.data)

export const getRegistration = (id: string) =>
  api.get<Registration>(`/registrations/${id}`).then(r => r.data)

export const cancelRegistration = (id: string) =>
  api.post<Registration>(`/registrations/${id}/cancel`).then(r => r.data)
```

```typescript
// src/api/notifications.ts
import api from './client'
import type { Notification, PaginatedResponse, EmailTemplate } from '../types'

export const getNotifications = (params?: { page?: number; limit?: number; status?: string }) =>
  api.get<PaginatedResponse<Notification>>('/notifications', { params }).then(r => r.data)

export const getNotification = (id: string) =>
  api.get<Notification>(`/notifications/${id}`).then(r => r.data)

export const getEmailTemplates = () =>
  api.get<EmailTemplate[]>('/admin/email-templates').then(r => r.data)

export const createEmailTemplate = (data: { name: string; subject: string; body: string; variables: string[] }) =>
  api.post<EmailTemplate>('/admin/email-templates', data).then(r => r.data)

export const updateEmailTemplate = (id: string, data: Partial<{ subject: string; body: string; variables: string[] }>) =>
  api.patch<EmailTemplate>(`/admin/email-templates/${id}`, data).then(r => r.data)

export const deleteEmailTemplate = (id: string) =>
  api.delete(`/admin/email-templates/${id}`)
```

```typescript
// src/api/analytics.ts
import api from './client'
import type { EventDashboard, TrendPoint, SystemAnalytics } from '../types'

export const getEventDashboard = (eventId: string) =>
  api.get<EventDashboard>(`/analytics/events/${eventId}/dashboard`).then(r => r.data)

export const getEventTrends = (eventId: string, params?: { period?: 'daily' | 'weekly'; from?: string; to?: string }) =>
  api.get<TrendPoint[]>(`/analytics/events/${eventId}/trends`, { params }).then(r => r.data)

export const exportReport = (eventId: string, data: { report_type: string; format: string; filters?: any }) =>
  api.post<{ message: string; report_id: string; estimated_time_seconds: number }>(
    `/analytics/events/${eventId}/export`, data
  ).then(r => r.data)

export const downloadReport = (reportId: string) =>
  api.get(`/analytics/reports/${reportId}/download`, { responseType: 'blob' }).then(r => r.data)

export const getSystemAnalytics = () =>
  api.get<SystemAnalytics>('/analytics/admin/system').then(r => r.data)
```

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/api/client.ts` | Axios instance + auth interceptors + silent refresh |
| `src/types/index.ts` | All TypeScript interfaces, enums, API types |
| `src/schemas/auth.schema.ts` | Login + register Zod schemas |
| `src/schemas/event.schema.ts` | Create + update event Zod schemas |
| `src/schemas/registration.schema.ts` | Export report Zod schema |
| `src/api/auth.ts` | Auth API functions |
| `src/api/events.ts` | Events API functions |
| `src/api/registrations.ts` | Registration API functions |
| `src/api/notifications.ts` | Notifications + email templates API functions |
| `src/api/analytics.ts` | Analytics + reports API functions |

---

## Acceptance Criteria

- [ ] Axios interceptor attaches Bearer token from localStorage
- [ ] On 401, interceptor attempts silent token refresh
- [ ] On refresh failure, clears storage and redirects to /login
- [ ] All API functions return typed responses
- [ ] Zod schemas provide clear error messages in Arabic/English
- [ ] TypeScript compiles with strict mode — no `any` in API layer
- [ ] API functions handle errors gracefully (never throw raw axios errors)
