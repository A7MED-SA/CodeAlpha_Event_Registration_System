import { Request, Response, NextFunction } from 'express'
import { ZodError } from 'zod'

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return
  }

  const appError = err as any
  if (appError.statusCode && typeof appError.statusCode === 'number') {
    res.status(appError.statusCode).json({
      error: {
        code: appError.code || 'APP_ERROR',
        message: appError.message || 'Error',
      },
    })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
    return
  }

  const statusCode = (err as any).statusCode || (err as any).status || 500
  console.error(`Unhandled error [${statusCode}]:`, err.message || err)

  res.status(statusCode).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: statusCode === 500 ? 'Something went wrong' : err.message,
    },
  })
}
