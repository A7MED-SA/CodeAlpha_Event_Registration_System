import { prisma } from '../config/database.js'
import type { Registration, Prisma } from '@prisma/client'

export function createRegistration(data: Prisma.RegistrationUncheckedCreateInput): Promise<Registration> {
  return prisma.registration.create({ data })
}

export function findRegistrationById(id: string) {
  return prisma.registration.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      event: { select: { id: true, title: true, date: true, location: true } },
    },
  })
}

export function findUserRegistration(userId: string, eventId: string): Promise<Registration | null> {
  return prisma.registration.findUnique({
    where: { userId_eventId: { userId, eventId } },
  })
}

export function countConfirmedRegistrations(eventId: string): Promise<number> {
  return prisma.registration.count({
    where: { eventId, status: 'CONFIRMED' },
  })
}

export function listUserRegistrations(params: {
  userId: string
  status?: 'CONFIRMED' | 'CANCELLED'
  skip: number
  take: number
}) {
  const where: Prisma.RegistrationWhereInput = { userId: params.userId }
  if (params.status) where.status = params.status

  return prisma.registration.findMany({
    where,
    skip: params.skip,
    take: params.take,
    include: {
      event: { select: { id: true, title: true, date: true, location: true, capacity: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export function countUserRegistrations(params: {
  userId: string
  status?: 'CONFIRMED' | 'CANCELLED'
}): Promise<number> {
  const where: Prisma.RegistrationWhereInput = { userId: params.userId }
  if (params.status) where.status = params.status

  return prisma.registration.count({ where })
}

export function updateRegistration(id: string, data: Prisma.RegistrationUpdateInput): Promise<Registration> {
  return prisma.registration.update({ where: { id }, data })
}

export function deleteRegistration(id: string): Promise<Registration> {
  return prisma.registration.delete({ where: { id } })
}
