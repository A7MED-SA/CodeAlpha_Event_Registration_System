import { z } from 'zod'

export const exportReportSchema = z.object({
  body: z.object({
    report_type: z.enum(['attendee_list', 'summary']),
    format: z.enum(['csv', 'pdf']),
    filters: z
      .object({
        status: z.enum(['confirmed', 'cancelled']).optional(),
        registered_after: z.string().datetime().optional(),
      })
      .optional(),
  }),
})

export const eventIdParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})

export const reportIdParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})

export const trendsQuerySchema = z.object({
  query: z.object({
    period: z.enum(['daily', 'weekly']).default('daily'),
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
  }),
})
