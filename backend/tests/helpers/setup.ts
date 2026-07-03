import { beforeAll, afterAll, beforeEach } from 'vitest'
import { prisma } from '../../src/config/database.js'

beforeAll(async () => {
  await prisma.$connect()
})

beforeEach(async () => {
  await prisma.analyticsReport.deleteMany()
  await prisma.emailNotification.deleteMany()
  await prisma.emailTemplate.deleteMany()
  await prisma.registration.deleteMany()
  await prisma.event.deleteMany()
  await prisma.user.deleteMany()
})

afterAll(async () => {
  await prisma.$disconnect()
})
