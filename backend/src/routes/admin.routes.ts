import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import {
  createEmailTemplateSchema,
  updateEmailTemplateSchema,
  emailTemplateParamsSchema,
} from '../schemas/email-template.schema.js'
import { updateRoleSchema } from '../schemas/user.schema.js'
import * as emailTemplateController from '../controllers/email-template.controller.js'
import * as userController from '../controllers/user.controller.js'

const router = Router()

router.post(
  '/email-templates',
  authenticate,
  authorize('ADMIN'),
  validate(createEmailTemplateSchema),
  emailTemplateController.create
)

router.get(
  '/email-templates',
  authenticate,
  authorize('ADMIN'),
  emailTemplateController.list
)

router.get(
  '/email-templates/:id',
  authenticate,
  authorize('ADMIN'),
  validate(emailTemplateParamsSchema),
  emailTemplateController.getById
)

router.patch(
  '/email-templates/:id',
  authenticate,
  authorize('ADMIN'),
  validate(updateEmailTemplateSchema),
  emailTemplateController.update
)

router.delete(
  '/email-templates/:id',
  authenticate,
  authorize('ADMIN'),
  validate(emailTemplateParamsSchema),
  emailTemplateController.remove
)

router.patch(
  '/users/:id/role',
  authenticate,
  authorize('ADMIN'),
  validate(updateRoleSchema),
  userController.updateRole
)

router.get(
  '/users',
  authenticate,
  authorize('ADMIN'),
  userController.listAll
)

export default router
