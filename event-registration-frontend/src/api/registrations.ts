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
