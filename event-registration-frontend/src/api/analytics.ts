import api from './client'
import type { EventDashboard, TrendPoint, SystemAnalytics } from '../types'

export const getEventDashboard = (eventId: string) =>
  api.get<EventDashboard>(`/analytics/events/${eventId}/dashboard`).then(r => r.data)

export const getEventTrends = (eventId: string, params?: { period?: 'daily' | 'weekly'; from?: string; to?: string }) =>
  api.get<TrendPoint[]>(`/analytics/events/${eventId}/trends`, { params }).then(r => r.data)

export const exportReport = (eventId: string, data: { report_type: string; format: string; filters?: any }) =>
  api.post<{ message: string; report_id: string; estimated_time_seconds: number }>(
    `/analytics/events/${eventId}/export`, data,
  ).then(r => r.data)

export const downloadReport = (reportId: string) =>
  api.get(`/analytics/reports/${reportId}/download`, { responseType: 'blob' }).then(r => r.data)

export const getSystemAnalytics = () =>
  api.get<SystemAnalytics>('/analytics/admin/system').then(r => r.data)
