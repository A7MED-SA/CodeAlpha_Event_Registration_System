import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { updateProfileSchema } from '../schemas/auth.schema.js'
import * as userController from '../controllers/user.controller.js'

const router = Router()

router.get('/me', authenticate, userController.me)
router.patch('/me', authenticate, validate(updateProfileSchema), userController.update)

export default router
