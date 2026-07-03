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
