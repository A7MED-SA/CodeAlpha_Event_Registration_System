import { Response, NextFunction } from 'express'
import { AuthenticatedRequest } from '../middleware/authenticate.js'
import * as notificationService from '../services/notification.service.js'

export async function list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await notificationService.listNotifications(
      req.user!.userId,
      req.query as any
    )
    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

export async function getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const notification = await notificationService.getNotification(
      String(req.params.id),
      req.user!.userId,
      req.user!.role as any
    )
    res.status(200).json(notification)
  } catch (error) {
    next(error)
  }
}
