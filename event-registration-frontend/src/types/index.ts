export const Role = {
  ATTENDEE: 'ATTENDEE',
  ORGANIZER: 'ORGANIZER',
  ADMIN: 'ADMIN',
} as const

export type Role = (typeof Role)[keyof typeof Role]

export const RegistrationStatus = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
} as const

export type RegistrationStatus = (typeof RegistrationStatus)[keyof typeof RegistrationStatus]

export const NotificationStatus = {
  QUEUED: 'QUEUED',
  SENT: 'SENT',
  FAILED: 'FAILED',
} as const

export type NotificationStatus = (typeof NotificationStatus)[keyof typeof NotificationStatus]

export interface User {
  id: string
  email: string
  name: string
  role: Role
  createdAt: string
}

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

export interface Registration {
  id: string
  status: RegistrationStatus
  user?: Pick<User, 'id' | 'name' | 'email'>
  event?: Pick<Event, 'id' | 'title' | 'date' | 'location'>
  eventId: string
  userId: string
  createdAt: string
}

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

export interface EventListParams {
  page?: number
  limit?: number
  search?: string
  organizerId?: string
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
