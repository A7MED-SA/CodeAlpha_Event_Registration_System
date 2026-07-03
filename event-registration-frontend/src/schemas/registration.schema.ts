import { z } from 'zod'

export const exportReportSchema = z.object({
  report_type: z.enum(['attendee_list', 'summary']),
  format: z.enum(['csv', 'pdf']),
  filters: z.object({
    status: z.string().optional(),
    registered_after: z.string().optional(),
  }).optional(),
})

export type ExportReportInput = z.infer<typeof exportReportSchema>
