import { Request, Response, NextFunction } from 'express'
import { registerUser, loginUser, refreshTokens } from '../services/auth.service.js'

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await registerUser(req.body)
    res.status(201).json(result)
  } catch (error) {
    next(error)
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await loginUser(req.body)
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function refresh(
  req: Request,
  res: Response,
  _next: NextFunction
): Promise<void> {
  try {
    const refreshToken = req.body?.refreshToken
    if (!refreshToken || typeof refreshToken !== 'string') {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Refresh token is required',
        },
      })
      return
    }

    const result = await refreshTokens(refreshToken)
    res.status(200).json(result)
  } catch (error) {
    console.error('[AUTH] Refresh error:', error)
    const err = error as any
    const statusCode = err.statusCode || 500
    res.status(statusCode).json({
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || 'Something went wrong',
      },
    })
  }
}
