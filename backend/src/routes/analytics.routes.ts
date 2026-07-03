import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import { analyticsLimiter, exportLimiter } from '../middleware/rateLimiter.js'
import {
  exportReportSchema,
  eventIdParamsSchema,
  reportIdParamsSchema,
  trendsQuerySchema,
} from '../schemas/analytics.schema.js'
import * as analyticsController from '../controllers/analytics.controller.js'
import { startReportWorker } from '../jobs/report.worker.js'

startReportWorker()

const router = Router()

router.use(authenticate)

router.get(
  '/events/:id/dashboard',
  authorize('ORGANIZER', 'ADMIN'),
  validate(eventIdParamsSchema),
  analyticsController.getDashboard
)

router.get(
  '/events/:id/trends',
  authorize('ORGANIZER', 'ADMIN'),
  validate(eventIdParamsSchema),
  validate(trendsQuerySchema),
  analyticsController.getTrends
)

router.post(
  '/events/:id/export',
  exportLimiter,
  authorize('ORGANIZER', 'ADMIN'),
  validate(eventIdParamsSchema),
  validate(exportReportSchema),
  analyticsController.exportReport
)

router.get(
  '/reports/:id/download',
  authorize('ORGANIZER', 'ADMIN'),
  validate(reportIdParamsSchema),
  analyticsController.downloadReport
)

router.get(
  '/admin/system',
  authorize('ADMIN'),
  analyticsController.getSystemStats
)

export default router
