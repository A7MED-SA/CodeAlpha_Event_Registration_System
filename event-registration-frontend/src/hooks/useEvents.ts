import { useQuery } from '@tanstack/react-query'
import * as eventsApi from '../api/events'
import type { EventListParams } from '../types'

export function useEvents(params: EventListParams) {
  return useQuery({
    queryKey: ['events', params],
    queryFn: () => eventsApi.getEvents(params),
  })
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: ['events', id],
    queryFn: () => eventsApi.getEvent(id),
    enabled: !!id,
  })
}
