import { Response, NextFunction } from 'express'
import { AuthenticatedRequest } from './authenticate.js'
import { ForbiddenError } from '../utils/errors.js'

export function authorize(...roles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new ForbiddenError('Authentication required')
    }

    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError('Insufficient permissions')
    }

    next()
  }
}
