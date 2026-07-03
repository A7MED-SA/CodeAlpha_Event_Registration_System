import { z } from 'zod'

export const createEmailTemplateSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    subject: z.string().min(1).max(500),
    body: z.string().min(1).max(5000),
    variables: z.array(z.string()).default([]),
  }),
})

export const updateEmailTemplateSchema = z.object({
  body: z.object({
    subject: z.string().min(1).max(500).optional(),
    body: z.string().min(1).max(5000).optional(),
    variables: z.array(z.string()).optional(),
  }),
})

export const emailTemplateParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})
