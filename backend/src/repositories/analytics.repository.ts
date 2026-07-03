import { prisma } from '../config/database.js'
import { Prisma } from '@prisma/client'

export function getRegistrationStats(eventId: string) {
  return Promise.all([
    prisma.registration.count({ where: { eventId, status: 'CONFIRMED' } }),
    prisma.registration.count({ where: { eventId, status: 'CANCELLED' } }),
  ])
}

export function getRegistrationTrends(
  eventId: string,
  from: Date,
  to: Date
) {
  return prisma.registration.findMany({
    where: { eventId, createdAt: { gte: from, lte: to } },
    select: { status: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  })
}

export function getAttendeeList(eventId: string, status?: string) {
  const where: Record<string, unknown> = { eventId }
  if (status) where.status = status.toUpperCase()

  return prisma.registration.findMany({
    where: where as any,
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  })
}

export function createReport(data: {
  reportType: string
  format: string
  eventId: string
  generatedById: string
  dataSnapshot?: Prisma.InputJsonValue
}) {
  return prisma.analyticsReport.create({
    data: {
      reportType: data.reportType,
      format: data.format,
      eventId: data.eventId,
      generatedById: data.generatedById,
      dataSnapshot: data.dataSnapshot ?? Prisma.JsonNull,
    },
  })
}

export function findReportById(id: string) {
  return prisma.analyticsReport.findUnique({ where: { id } })
}

export function updateReport(
  id: string,
  data: { fileUrl?: string; dataSnapshot?: Prisma.InputJsonValue }
) {
  return prisma.analyticsReport.update({
    where: { id },
    data: {
      ...(data.fileUrl !== undefined ? { fileUrl: data.fileUrl } : {}),
      ...(data.dataSnapshot !== undefined ? { dataSnapshot: data.dataSnapshot } : {}),
    },
  })
}

export function countTotalUsers() {
  return prisma.user.count()
}

export function countTotalEvents() {
  return prisma.event.count()
}

export function countTotalRegistrations() {
  return prisma.registration.count()
}

export function getNotificationStats() {
  return prisma.emailNotification.groupBy({
    by: ['status'],
    _count: true,
  })
}

export function getMonthlyRegistrations() {
  return prisma.registration.findMany({
    select: { createdAt: true },
    orderBy: { createdAt: 'asc' },
  })
}

export function getTopEvents(limit: number = 5) {
  return prisma.event.findMany({
    take: limit,
    orderBy: { registrations: { _count: 'desc' } },
    include: {
      _count: { select: { registrations: true } },
    },
  })
}
