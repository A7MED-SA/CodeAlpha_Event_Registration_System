import { prisma } from '../config/database.js'
import type { User, Role } from '@prisma/client'
import { Prisma } from '@prisma/client'

export function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } })
}

export function findUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id } })
}

export function createUser(data: {
  email: string
  passwordHash: string
  name: string
  role?: Role
}): Promise<User> {
  return prisma.user.create({ data })
}

export function updateUser(
  id: string,
  data: Partial<{ name: string; passwordHash: string }>
): Promise<User> {
  return prisma.user.update({ where: { id }, data })
}

export function updateUserRole(id: string, role: Role): Promise<User> {
  return prisma.user.update({ where: { id }, data: { role } })
}

export function listUsers(params: {
  skip: number
  take: number
  role?: Role
}): Promise<User[]> {
  const where: Prisma.UserWhereInput = {}
  if (params.role) where.role = params.role
  return prisma.user.findMany({
    where,
    skip: params.skip,
    take: params.take,
    orderBy: { createdAt: 'desc' },
  })
}

export function countUsers(role?: Role): Promise<number> {
  const where: Prisma.UserWhereInput = {}
  if (role) where.role = role
  return prisma.user.count({ where })
}
