import * as eventRepo from '../repositories/event.repository.js'
import { NotFoundError, ForbiddenError } from '../utils/errors.js'
import { prisma } from '../config/database.js'
import { sendEventUpdate, scheduleEventReminder } from './email.service.js'
import type { Prisma, Role } from '@prisma/client'

export async function listEvents(query: Record<string, unknown>) {
  const page = Number(query.page) || 1
  const limit = Number(query.limit) || 20
  const sortBy = (query.sortBy as 'date' | 'title' | 'createdAt') ?? 'date'
  const sortOrder = (query.sortOrder as 'asc' | 'desc') ?? 'asc'
  const search = query.search as string | undefined
  const dateFrom = query.dateFrom as string | undefined
  const dateTo = query.dateTo as string | undefined

  const where: Prisma.EventWhereInput = {}

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } },
    ]
  }

  if (dateFrom || dateTo) {
    where.date = {}
    if (dateFrom) where.date.gte = new Date(dateFrom)
    if (dateTo) where.date.lte = new Date(dateTo)
  }

  if (query.organizerId) {
    where.organizerId = query.organizerId as string
  }

  const orderBy: Prisma.EventOrderByWithRelationInput = { [sortBy]: sortOrder }
  const skip = (page - 1) * limit

  const [data, total] = await Promise.all([
    eventRepo.listEvents({ where, orderBy, skip, take: limit }),
    eventRepo.countEvents(where),
  ])

  const eventIds = data.map((e) => e.id)
  const confirmedCounts = eventIds.length > 0
    ? await prisma.registration.groupBy({
        by: ['eventId'],
        where: { eventId: { in: eventIds }, status: 'CONFIRMED' },
        _count: true,
      })
    : []
  const countMap = new Map(confirmedCounts.map((c) => [c.eventId, c._count]))

  return {
    data: data.map((e) => ({
      id: e.id,
      title: e.title,
      date: e.date,
      location: e.location,
      capacity: e.capacity,
      registrationsCount: countMap.get(e.id) || 0,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function getEvent(id: string) {
  const event = await eventRepo.findEventById(id)
  if (!event) {
    throw new NotFoundError('Event')
  }

  const confirmedCount = await prisma.registration.count({
    where: { eventId: id, status: 'CONFIRMED' },
  })

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    date: event.date,
    location: event.location,
    capacity: event.capacity,
    registrationsCount: confirmedCount,
    organizer: event.organizer,
    createdAt: event.createdAt,
  }
}

export async function createEvent(data: {
  title: string
  description?: string
  date: string
  location: string
  capacity: number
}, organizerId: string) {
  const event = await eventRepo.createEvent({
    title: data.title,
    description: data.description,
    date: new Date(data.date),
    location: data.location,
    capacity: data.capacity,
    organizerId,
  })

  const organizer = await prisma.user.findUnique({ where: { id: organizerId } })
  if (organizer) {
    await scheduleEventReminder(event, organizer)
  }

  return event
}

export async function updateEvent(
  id: string,
  data: {
    title?: string
    description?: string
    date?: string
    location?: string
    capacity?: number
  },
  userId: string,
  userRole: Role
) {
  const existing = await eventRepo.findEventByIdRaw(id)
  if (!existing) {
    throw new NotFoundError('Event')
  }

  if (userRole === 'ORGANIZER' && existing.organizerId !== userId) {
    throw new ForbiddenError('You can only update your own events')
  }

  const updateData: Prisma.EventUpdateInput = {}
  if (data.title) updateData.title = data.title
  if (data.description !== undefined) updateData.description = data.description
  if (data.date) updateData.date = new Date(data.date)
  if (data.location) updateData.location = data.location
  if (data.capacity) updateData.capacity = data.capacity

  const event = await eventRepo.updateEvent(id, updateData)

  const confirmedRegs = await prisma.registration.findMany({
    where: { eventId: id, status: 'CONFIRMED' },
    include: { user: true },
  })
  for (const reg of confirmedRegs) {
    await sendEventUpdate(reg.user, event)
  }

  return event
}

export async function deleteEvent(id: string, userId: string, userRole: Role) {
  const existing = await eventRepo.findEventByIdRaw(id)
  if (!existing) {
    throw new NotFoundError('Event')
  }

  if (userRole === 'ORGANIZER' && existing.organizerId !== userId) {
    throw new ForbiddenError('You can only delete your own events')
  }

  await eventRepo.deleteEvent(id)
}

export async function getEventRegistrations(
  eventId: string,
  page: number,
  limit: number,
  userId: string,
  userRole: Role
) {
  const event = await eventRepo.findEventByIdRaw(eventId)
  if (!event) {
    throw new NotFoundError('Event')
  }

  if (userRole === 'ORGANIZER' && event.organizerId !== userId) {
    throw new ForbiddenError('You can only view registrations for your own events')
  }

  const skip = (page - 1) * limit
  const [data, total] = await Promise.all([
    eventRepo.findEventRegistrations({ eventId, skip, take: limit }),
    eventRepo.countEventRegistrations(eventId),
  ])

  return {
    data,
    meta: { page, limit, total },
  }
}
