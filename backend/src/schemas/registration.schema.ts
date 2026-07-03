import { z } from 'zod'

export const registerParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})

export const listRegistrationsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
  }),
})

export const registrationIdParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})
