import { createContext, useState, useCallback, useMemo, useEffect } from 'react'
import type { User } from '../types'
import * as authApi from '../api/auth'
import axios from 'axios'
import { API_URL } from '../utils/constants'
import { queryClient } from '../main'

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

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const clearAuth = useCallback(() => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setUser(null)
    queryClient.clear()
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => clearAuth()
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [clearAuth])

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'accessToken' && !e.newValue) {
        setUser(null)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    const rToken = localStorage.getItem('refreshToken')
    if (!token && !rToken) {
      setIsLoading(false)
      return
    }

    const hydrate = async () => {
      try {
        if (token) {
          try {
            const res = await axios.get(`${API_URL}/users/me`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            setUser(res.data)
            return
          } catch {
            /* token expired, fall through to refresh */
          }
        }

        if (rToken) {
          const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken: rToken })
          const { accessToken: newAccess, refreshToken: newRefresh } = res.data
          localStorage.setItem('accessToken', newAccess)
          localStorage.setItem('refreshToken', newRefresh)
          const profileRes = await axios.get(`${API_URL}/users/me`, {
            headers: { Authorization: `Bearer ${newAccess}` },
          })
          setUser(profileRes.data)
        } else {
          clearAuth()
        }
      } catch {
        clearAuth()
      } finally {
        setIsLoading(false)
      }
    }

    hydrate()
  }, [clearAuth])

  const login = useCallback(async (email: string, password: string) => {
    const { user, accessToken, refreshToken } = await authApi.login(email, password)
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    setUser(user)
  }, [])

  const register = useCallback(async (data: { name: string; email: string; password: string }) => {
    const { user, accessToken, refreshToken } = await authApi.register(data)
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    setUser(user)
  }, [])

  const logout = useCallback(() => {
    clearAuth()
  }, [clearAuth])

  const updateUser = useCallback((updated: User) => {
    setUser(updated)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      register,
      logout,
      updateUser,
    }),
    [user, isLoading, login, register, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
