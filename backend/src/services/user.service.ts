import { findUserById, updateUser, updateUserRole, listUsers, countUsers } from '../repositories/user.repository.js'
import { hashPassword } from '../utils/password.js'
import { NotFoundError, ForbiddenError } from '../utils/errors.js'
import type { User, Role } from '@prisma/client'

export async function getProfile(userId: string): Promise<Omit<User, 'passwordHash'>> {
  const user = await findUserById(userId)
  if (!user) {
    throw new NotFoundError('User')
  }
  const { passwordHash: _, ...safeUser } = user
  return safeUser
}

export async function updateProfile(
  userId: string,
  data: { name?: string; password?: string }
): Promise<Omit<User, 'passwordHash'>> {
  const updateData: { name?: string; passwordHash?: string } = {}

  if (data.name) {
    updateData.name = data.name
  }

  if (data.password) {
    updateData.passwordHash = await hashPassword(data.password)
  }

  const user = await updateUser(userId, updateData)
  const { passwordHash: _, ...safeUser } = user
  return safeUser
}

export async function promoteUserRole(
  targetUserId: string,
  newRole: Role,
  actorId: string
): Promise<Omit<User, 'passwordHash'>> {
  if (actorId === targetUserId) {
    throw new ForbiddenError('You cannot change your own role')
  }

  const target = await findUserById(targetUserId)
  if (!target) {
    throw new NotFoundError('User')
  }

  if (target.role === newRole) {
    throw new ForbiddenError(`User already has role ${newRole}`)
  }

  const user = await updateUserRole(targetUserId, newRole)
  const { passwordHash: _, ...safeUser } = user
  return safeUser
}

export async function listAllUsers(query: {
  page?: number
  limit?: number
  role?: Role
}) {
  const page = Number(query.page) || 1
  const limit = Number(query.limit) || 20
  const skip = (page - 1) * limit

  const [data, total] = await Promise.all([
    listUsers({ skip, take: limit, role: query.role }),
    countUsers(query.role),
  ])

  const safeData = data.map(({ passwordHash: _, ...user }) => user)

  return {
    data: safeData,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}
