import { Router } from 'express'
import authRoutes from './auth.routes.js'
import userRoutes from './user.routes.js'
import eventRoutes from './event.routes.js'
import registrationRoutes from './registration.routes.js'
import notificationRoutes from './notification.routes.js'
import adminRoutes from './admin.routes.js'
import analyticsRoutes from './analytics.routes.js'

const routes = Router()

routes.use('/auth', authRoutes)
routes.use('/users', userRoutes)
routes.use('/events', eventRoutes)
routes.use('/registrations', registrationRoutes)
routes.use('/notifications', notificationRoutes)
routes.use('/admin', adminRoutes)
routes.use('/analytics', analyticsRoutes)

routes.get('/ping', (_req, res) => {
  res.json({ message: 'pong' })
})

export { routes }
