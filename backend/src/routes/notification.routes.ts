import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import {
  listNotificationsQuerySchema,
  notificationParamsSchema,
} from '../schemas/notification.schema.js'
import * as notificationController from '../controllers/notification.controller.js'

const router = Router()

router.get(
  '/',
  authenticate,
  validate(listNotificationsQuerySchema),
  notificationController.list
)

router.get(
  '/:id',
  authenticate,
  validate(notificationParamsSchema),
  notificationController.getById
)

export default router
