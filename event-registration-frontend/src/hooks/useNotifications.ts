import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as notificationsApi from '../api/notifications'
import { useAuth } from './useAuth'

export function useNotifications(params?: { page?: number; limit?: number; status?: string }) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['notifications', user?.id, params],
    queryFn: () => notificationsApi.getNotifications(params),
    enabled: !!user,
  })
}

export function useEmailTemplates() {
  return useQuery({
    queryKey: ['email-templates'],
    queryFn: () => notificationsApi.getEmailTemplates(),
  })
}

export function useCreateEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: notificationsApi.createEmailTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<{ name: string; subject: string; body: string; variables: string[] }> }) =>
      notificationsApi.updateEmailTemplate(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: notificationsApi.deleteEmailTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}
