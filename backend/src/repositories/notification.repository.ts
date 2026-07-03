import { prisma } from '../config/database.js'
import type { Prisma } from '@prisma/client'

export function createNotification(data: Prisma.EmailNotificationUncheckedCreateInput) {
  return prisma.emailNotification.create({ data })
}

export function findNotificationById(id: string) {
  return prisma.emailNotification.findUnique({
    where: { id },
    include: {
      event: { select: { title: true } },
    },
  })
}

export function listNotifications(params: {
  userId: string
  status?: 'QUEUED' | 'SENT' | 'FAILED'
  skip: number
  take: number
}) {
  const where: Prisma.EmailNotificationWhereInput = { userId: params.userId }
  if (params.status) where.status = params.status

  return prisma.emailNotification.findMany({
    where,
    skip: params.skip,
    take: params.take,
    include: {
      event: { select: { title: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export function countNotifications(params: {
  userId: string
  status?: 'QUEUED' | 'SENT' | 'FAILED'
}): Promise<number> {
  const where: Prisma.EmailNotificationWhereInput = { userId: params.userId }
  if (params.status) where.status = params.status
  return prisma.emailNotification.count({ where })
}

export function updateNotificationStatus(
  id: string,
  status: 'QUEUED' | 'SENT' | 'FAILED',
  sentAt?: Date
) {
  return prisma.emailNotification.update({
    where: { id },
    data: { status, ...(sentAt ? { sentAt } : {}) },
  })
}
