import { prisma } from '../../src/config/database.js'
import { hashPassword } from '../../src/utils/password.js'

export async function createUser(overrides: Partial<{
  email: string
  password: string
  name: string
  role: 'ATTENDEE' | 'ORGANIZER' | 'ADMIN'
}> = {}) {
  const password = overrides.password ?? 'TestPass123'
  const hashed = await hashPassword(password)

  return prisma.user.create({
    data: {
      email: overrides.email ?? `test-${Date.now()}@example.com`,
      passwordHash: hashed,
      name: overrides.name ?? 'Test User',
      role: overrides.role ?? 'ATTENDEE',
    },
  })
}

export async function createEvent(overrides: Partial<{
  title: string
  description: string
  date: Date
  location: string
  capacity: number
  organizerId: string
}> = {}) {
  return prisma.event.create({
    data: {
      title: overrides.title ?? 'Test Event',
      description: overrides.description ?? 'Test description',
      date: overrides.date ?? new Date('2027-01-01'),
      location: overrides.location ?? 'Test Location',
      capacity: overrides.capacity ?? 100,
      organizerId: overrides.organizerId!,
    },
  })
}

export async function createRegistration(overrides: Partial<{
  userId: string
  eventId: string
  status: 'CONFIRMED' | 'CANCELLED'
}> = {}) {
  return prisma.registration.create({
    data: {
      userId: overrides.userId!,
      eventId: overrides.eventId!,
      status: overrides.status ?? 'CONFIRMED',
    },
  })
}
