import { z } from 'zod'

export const createEventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().max(2000).optional(),
  date: z.string().min(1, 'Date is required').refine(
    (val) => new Date(val) > new Date(),
    'Event date must be in the future',
  ),
  location: z.string().min(1, 'Location is required').max(300),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(100000),
})

export const updateEventSchema = createEventSchema.partial()

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
