import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as registrationsApi from '../api/registrations'
import { useAuth } from './useAuth'
import type { Registration, PaginatedResponse } from '../types'

export function useMyRegistrations(params?: { page?: number; limit?: number; status?: string }) {
  const { isAuthenticated, user } = useAuth()

  return useQuery({
    queryKey: ['registrations', user?.id, params],
    queryFn: () => registrationsApi.getMyRegistrations(params),
    enabled: isAuthenticated,
  })
}

export function useRegisterForEvent(eventId: string) {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: () => registrationsApi.registerForEvent(eventId),
    onSuccess: (newRegistration) => {
      const queryKey = ['registrations', user?.id]
      const existing = queryClient.getQueriesData<PaginatedResponse<Registration>>({ queryKey })

      existing.forEach(([key, data]) => {
        if (data) {
          const exists = data.data.find((r) => r.id === newRegistration.id)
          queryClient.setQueryData(key, {
            ...data,
            data: exists
              ? data.data.map((r) => (r.id === newRegistration.id ? newRegistration : r))
              : [newRegistration, ...data.data],
            meta: { ...data.meta, total: exists ? data.meta.total : data.meta.total + 1 },
          })
        }
      })

      const eventQueryKey = ['event', eventId]
      const eventData = queryClient.getQueryData<any>(eventQueryKey)
      if (eventData) {
        queryClient.setQueryData(eventQueryKey, {
          ...eventData,
          registrationsCount: (eventData.registrationsCount || 0) + 1,
        })
      }

      queryClient.invalidateQueries({ queryKey: ['registrations'] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })
}

export function useCancelRegistration() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: (registrationId: string) => registrationsApi.cancelRegistration(registrationId),
    onSuccess: (cancelledRegistration) => {
      const queryKey = ['registrations', user?.id]
      const existing = queryClient.getQueriesData<PaginatedResponse<Registration>>({ queryKey })

      existing.forEach(([key, data]) => {
        if (data) {
          queryClient.setQueryData(key, {
            ...data,
            data: data.data.map((r) =>
              r.id === cancelledRegistration.id ? { ...r, status: 'CANCELLED' as const } : r
            ),
          })
        }
      })

      const eventQueryKey = ['event', cancelledRegistration.eventId]
      const eventData = queryClient.getQueryData<any>(eventQueryKey)
      if (eventData && eventData.registrationsCount > 0) {
        queryClient.setQueryData(eventQueryKey, {
          ...eventData,
          registrationsCount: eventData.registrationsCount - 1,
        })
      }

      queryClient.invalidateQueries({ queryKey: ['registrations'] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })
}
