import { z } from 'zod'

export const createEventSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    description: z.string().max(2000).optional(),
    date: z.string().refine(val => !isNaN(Date.parse(val)), {
      message: 'Invalid date format',
    }).refine(val => new Date(val) > new Date(), {
      message: 'Event date must be in the future',
    }),
    location: z.string().min(1).max(300),
    capacity: z.number().int().min(1).max(100000),
  }),
})

export const updateEventSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200).optional(),
    description: z.string().max(2000).optional(),
    date: z.string().refine(val => !isNaN(Date.parse(val)), {
      message: 'Invalid date format',
    }).optional(),
    location: z.string().min(1).max(300).optional(),
    capacity: z.number().int().min(1).max(100000).optional(),
  }),
})

export const eventParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
})

export const listEventsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().optional(),
    organizerId: z.string().optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional(),
    sortBy: z.enum(['date', 'title', 'createdAt']).default('date'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  }),
})
