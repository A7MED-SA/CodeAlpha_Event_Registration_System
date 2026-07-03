import { z } from 'zod'

export const listNotificationsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['QUEUED', 'SENT', 'FAILED']).optional(),
  }),
})

export const notificationParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})
