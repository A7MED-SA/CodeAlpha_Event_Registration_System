import { createUser, findUserByEmail, findUserById } from '../repositories/user.repository.js'
import { hashPassword, comparePassword } from '../utils/password.js'
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js'
import { ConflictError, UnauthorizedError } from '../utils/errors.js'
import type { Role } from '@prisma/client'
import type { AuthResponse, TokenPair } from '../types/index.js'

export async function registerUser(data: {
  email: string
  password: string
  name: string
  role?: Role
}): Promise<AuthResponse> {
  const existing = await findUserByEmail(data.email)
  if (existing) {
    throw new ConflictError('Email already registered')
  }

  const passwordHash = await hashPassword(data.password)
  const user = await createUser({
    email: data.email,
    name: data.name,
    passwordHash,
    role: data.role,
  })

  const accessToken = generateAccessToken(user.id, user.role)
  const refreshToken = generateRefreshToken(user.id)

  const { passwordHash: _, ...safeUser } = user
  return { user: safeUser, accessToken, refreshToken }
}

export async function loginUser(data: {
  email: string
  password: string
}): Promise<AuthResponse> {
  const user = await findUserByEmail(data.email)
  if (!user) {
    throw new UnauthorizedError('Invalid email or password')
  }

  const valid = await comparePassword(data.password, user.passwordHash)
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password')
  }

  const accessToken = generateAccessToken(user.id, user.role)
  const refreshToken = generateRefreshToken(user.id)

  const { passwordHash: _, ...safeUser } = user
  return { user: safeUser, accessToken, refreshToken }
}

export async function refreshTokens(token: string): Promise<TokenPair> {
  const payload = verifyRefreshToken(token)

  let user
  try {
    user = await findUserById(payload.userId)
  } catch (dbError) {
    console.error('[REFRESH] Database error in findUserById:', dbError)
    throw new UnauthorizedError('Authentication failed')
  }

  if (!user) {
    throw new UnauthorizedError('User not found')
  }

  let accessToken: string, newRefreshToken: string
  try {
    accessToken = generateAccessToken(user.id, user.role)
    newRefreshToken = generateRefreshToken(user.id)
  } catch (jwtError) {
    console.error('[REFRESH] JWT sign error:', jwtError)
    throw new UnauthorizedError('Authentication failed')
  }

  return { accessToken, refreshToken: newRefreshToken }
}
