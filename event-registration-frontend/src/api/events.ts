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
