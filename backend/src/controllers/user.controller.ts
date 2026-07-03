import { Response, NextFunction } from 'express'
import { AuthenticatedRequest } from '../middleware/authenticate.js'
import { getProfile, updateProfile, promoteUserRole, listAllUsers } from '../services/user.service.js'

export async function me(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await getProfile(req.user!.userId)
    res.status(200).json(user)
  } catch (error) {
    next(error)
  }
}

export async function update(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await updateProfile(req.user!.userId, req.body)
    res.status(200).json(user)
  } catch (error) {
    next(error)
  }
}

export async function updateRole(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await promoteUserRole(
      String(req.params.id),
      req.body.role,
      req.user!.userId
    )
    res.status(200).json(user)
  } catch (error) {
    next(error)
  }
}

export async function listAll(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listAllUsers(req.query as any)
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}
