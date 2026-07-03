import type { User, Event, Registration, Role } from '@prisma/client'

export type { User, Event, Registration, Role }

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  user: Omit<User, 'passwordHash'>
  accessToken: string
  refreshToken: string
}
