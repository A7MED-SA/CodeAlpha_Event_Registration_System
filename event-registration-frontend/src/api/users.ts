import api from './client'
import type { User, PaginatedResponse } from '../types'

export const getUsers = (params?: { page?: number; limit?: number; role?: string }) =>
  api.get<PaginatedResponse<User>>('/admin/users', { params }).then(r => r.data)

export const updateUserRole = (id: string, role: string) =>
  api.patch<User>(`/admin/users/${id}/role`, { role }).then(r => r.data)
