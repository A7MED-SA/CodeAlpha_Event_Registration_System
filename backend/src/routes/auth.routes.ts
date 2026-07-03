import { Router } from 'express'
import { validate } from '../middleware/validate.js'
import { authLimiter } from '../middleware/rateLimiter.js'
import { registerSchema, loginSchema, refreshSchema } from '../schemas/auth.schema.js'
import * as authController from '../controllers/auth.controller.js'

const router = Router()

router.use(authLimiter)

router.post('/register', validate(registerSchema), authController.register)
router.post('/login', validate(loginSchema), authController.login)
router.post('/refresh', validate(refreshSchema), authController.refresh)

export default router
