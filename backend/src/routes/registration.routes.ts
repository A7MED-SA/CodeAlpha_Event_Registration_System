import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import {
  listRegistrationsQuerySchema,
  registrationIdParamsSchema,
} from '../schemas/registration.schema.js'
import * as registrationController from '../controllers/registration.controller.js'

const router = Router()

router.get(
  '/',
  authenticate,
  validate(listRegistrationsQuerySchema),
  registrationController.list
)

router.get(
  '/:id',
  authenticate,
  validate(registrationIdParamsSchema),
  registrationController.getById
)

router.post(
  '/:id/cancel',
  authenticate,
  validate(registrationIdParamsSchema),
  registrationController.cancel
)

export default router
