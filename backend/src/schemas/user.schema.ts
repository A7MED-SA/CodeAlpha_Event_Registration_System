import { z } from 'zod'

export const updateRoleSchema = z.object({
  body: z.object({
    role: z.enum(['ATTENDEE', 'ORGANIZER', 'ADMIN']),
  }),
})

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  role: z.enum(['ATTENDEE', 'ORGANIZER', 'ADMIN']).optional(),
})
