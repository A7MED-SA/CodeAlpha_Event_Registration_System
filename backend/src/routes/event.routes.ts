import { Router } from 'express'
import { authenticate, optionalAuth } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import {
  createEventSchema,
  updateEventSchema,
  eventParamsSchema,
  listEventsQuerySchema,
} from '../schemas/event.schema.js'
import { registerParamsSchema } from '../schemas/registration.schema.js'
import * as eventController from '../controllers/event.controller.js'
import * as registrationController from '../controllers/registration.controller.js'

const router = Router()

router.get('/', optionalAuth, validate(listEventsQuerySchema), eventController.list)
router.get('/:id', validate(eventParamsSchema), eventController.getById)

router.post(
  '/',
  authenticate,
  authorize('ORGANIZER', 'ADMIN'),
  validate(createEventSchema),
  eventController.create
)

router.patch(
  '/:id',
  authenticate,
  authorize('ORGANIZER', 'ADMIN'),
  validate(updateEventSchema),
  eventController.update
)

router.delete(
  '/:id',
  authenticate,
  authorize('ORGANIZER', 'ADMIN'),
  validate(eventParamsSchema),
  eventController.remove
)

router.get(
  '/:id/registrations',
  authenticate,
  authorize('ORGANIZER', 'ADMIN'),
  eventController.listRegistrations
)

router.post(
  '/:id/register',
  authenticate,
  validate(registerParamsSchema),
  registrationController.register
)

export default router
