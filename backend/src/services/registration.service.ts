import { findEventByIdRaw } from '../repositories/event.repository.js'
import * as regRepo from '../repositories/registration.repository.js'
import { NotFoundError, ForbiddenError, ConflictError } from '../utils/errors.js'
import { prisma } from '../config/database.js'
import { sendRegistrationConfirmation, sendCancellationNotice } from './email.service.js'
import type { Role } from '@prisma/client'

export async function registerForEvent(eventId: string, userId: string) {
  const event = await findEventByIdRaw(eventId)
  if (!event) {
    throw new NotFoundError('Event')
  }

  const confirmedCount = await regRepo.countConfirmedRegistrations(eventId)
  if (confirmedCount >= event.capacity) {
    throw new ConflictError('Event has reached capacity')
  }

  const existing = await regRepo.findUserRegistration(userId, eventId)
  if (existing) {
    if (existing.status === 'CONFIRMED') {
      throw new ConflictError('Already registered for this event')
    }
    const registration = await regRepo.updateRegistration(existing.id, { status: 'CONFIRMED' })
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (user) {
      const cancelLink = `http://localhost:3000/api/v1/registrations/${registration.id}/cancel`
      await sendRegistrationConfirmation(user, event, registration, cancelLink)
    }
    return registration
  }

  const registration = await regRepo.createRegistration({
    userId,
    eventId,
    status: 'CONFIRMED',
  })

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (user) {
    const cancelLink = `http://localhost:3000/api/v1/registrations/${registration.id}/cancel`
    await sendRegistrationConfirmation(user, event, registration, cancelLink)
  }

  return registration
}

export async function listUserRegistrations(
  userId: string,
  query: { page?: number; limit?: number; status?: 'CONFIRMED' | 'CANCELLED' }
) {
  const page = Number(query.page) || 1
  const limit = Number(query.limit) || 20
  const skip = (page - 1) * limit

  const [data, total] = await Promise.all([
    regRepo.listUserRegistrations({ userId, status: query.status, skip, take: limit }),
    regRepo.countUserRegistrations({ userId, status: query.status }),
  ])

  return {
    data: data.map((r) => ({
      id: r.id,
      eventId: r.eventId,
      status: r.status,
      createdAt: r.createdAt,
      event: r.event,
    })),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

export async function getRegistration(id: string, userId: string, userRole: Role) {
  const registration = await regRepo.findRegistrationById(id)
  if (!registration) {
    throw new NotFoundError('Registration')
  }

  const isOwner = registration.userId === userId
  const isAdmin = userRole === 'ADMIN'
  const isEventOrganizer = registration.event.id === userId

  if (!isOwner && !isAdmin && !isEventOrganizer) {
    throw new ForbiddenError('You do not have access to this registration')
  }

  return registration
}

export async function cancelRegistration(id: string, userId: string, userRole: Role) {
  const registration = await regRepo.findRegistrationById(id)
  if (!registration) {
    throw new NotFoundError('Registration')
  }

  if (registration.userId !== userId && userRole !== 'ADMIN') {
    throw new ForbiddenError('You can only cancel your own registrations')
  }

  if (registration.status === 'CANCELLED') {
    throw new ConflictError('Registration is already cancelled')
  }

  const updated = await regRepo.updateRegistration(id, { status: 'CANCELLED' })

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (user) {
    const event = await findEventByIdRaw(registration.eventId)
    if (event) {
      await sendCancellationNotice(user, event)
    }
  }

  return updated
}
