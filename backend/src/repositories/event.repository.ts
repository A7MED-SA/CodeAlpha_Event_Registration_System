import { prisma } from '../config/database.js'
import type { Prisma } from '@prisma/client'

export function findEventById(id: string) {
  return prisma.event.findUnique({
    where: { id },
    include: {
      _count: { select: { registrations: true } },
      organizer: { select: { id: true, name: true } },
    },
  })
}

export function findEventByIdRaw(id: string) {
  return prisma.event.findUnique({ where: { id } })
}

export function listEvents(params: {
  where: Prisma.EventWhereInput
  orderBy: Prisma.EventOrderByWithRelationInput
  skip: number
  take: number
}) {
  return prisma.event.findMany({
    where: params.where,
    orderBy: params.orderBy,
    skip: params.skip,
    take: params.take,
    include: {
      _count: { select: { registrations: true } },
    },
  })
}

export function countEvents(where: Prisma.EventWhereInput) {
  return prisma.event.count({ where })
}

export function createEvent(data: Prisma.EventUncheckedCreateInput) {
  return prisma.event.create({ data })
}

export function updateEvent(id: string, data: Prisma.EventUpdateInput) {
  return prisma.event.update({ where: { id }, data })
}

export function deleteEvent(id: string) {
  return prisma.event.delete({ where: { id } })
}

export function findEventRegistrations(params: {
  eventId: string
  skip: number
  take: number
}) {
  return prisma.registration.findMany({
    where: { eventId: params.eventId },
    skip: params.skip,
    take: params.take,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export function countEventRegistrations(eventId: string) {
  return prisma.registration.count({ where: { eventId } })
}
