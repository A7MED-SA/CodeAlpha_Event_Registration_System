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
