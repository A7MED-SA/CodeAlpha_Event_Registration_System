import * as notifRepo from '../repositories/notification.repository.js'
import { NotFoundError, ForbiddenError } from '../utils/errors.js'
import type { Role } from '@prisma/client'

export async function listNotifications(
  userId: string,
  query: { page?: number; limit?: number; status?: 'QUEUED' | 'SENT' | 'FAILED' }
) {
  const page = Number(query.page) || 1
  const limit = Number(query.limit) || 20
  const skip = (page - 1) * limit

  const [data, total] = await Promise.all([
    notifRepo.listNotifications({ userId, status: query.status, skip, take: limit }),
    notifRepo.countNotifications({ userId, status: query.status }),
  ])

  return {
    data: data.map((n) => ({
      id: n.id,
      subject: n.subject,
      status: n.status,
      sentAt: n.sentAt,
      createdAt: n.createdAt,
      event: n.event ? { title: n.event.title } : null,
    })),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

export async function getNotification(id: string, userId: string, userRole: Role) {
  const notification = await notifRepo.findNotificationById(id)
  if (!notification) {
    throw new NotFoundError('Notification')
  }

  if (notification.userId !== userId && userRole !== 'ADMIN') {
    throw new ForbiddenError('You do not have access to this notification')
  }

  return notification
}
