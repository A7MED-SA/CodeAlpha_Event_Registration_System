import { Request, Response, NextFunction } from 'express'
import { AuthenticatedRequest } from '../middleware/authenticate.js'
import * as registrationService from '../services/registration.service.js'

export async function register(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const registration = await registrationService.registerForEvent(
      String(req.params.id),
      req.user!.userId
    )
    res.status(201).json(registration)
  } catch (error) {
    next(error)
  }
}

export async function list(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await registrationService.listUserRegistrations(
      req.user!.userId,
      req.query as any
    )
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function getById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const registration = await registrationService.getRegistration(
      String(req.params.id),
      req.user!.userId,
      req.user!.role as any
    )
    res.status(200).json(registration)
  } catch (error) {
    next(error)
  }
}

export async function cancel(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const registration = await registrationService.cancelRegistration(
      String(req.params.id),
      req.user!.userId,
      req.user!.role as any
    )
    res.status(200).json(registration)
  } catch (error) {
    next(error)
  }
}
