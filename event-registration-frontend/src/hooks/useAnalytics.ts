import { useQuery, useMutation } from '@tanstack/react-query'
import * as analyticsApi from '../api/analytics'

export function useEventDashboard(eventId: string) {
  return useQuery({
    queryKey: ['analytics', 'dashboard', eventId],
    queryFn: () => analyticsApi.getEventDashboard(eventId),
    enabled: !!eventId,
    refetchInterval: 30_000,
  })
}

export function useEventTrends(eventId: string, params?: { period?: string; from?: string; to?: string }) {
  return useQuery({
    queryKey: ['analytics', 'trends', eventId, params],
    queryFn: () => analyticsApi.getEventTrends(eventId, params as any),
    enabled: !!eventId,
  })
}

export function useExportReport(eventId: string) {
  return useMutation({
    mutationFn: (data: { report_type: string; format: string; filters?: any }) =>
      analyticsApi.exportReport(eventId, data),
  })
}

export function useSystemAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'system'],
    queryFn: () => analyticsApi.getSystemAnalytics(),
    refetchInterval: 60_000,
  })
}
