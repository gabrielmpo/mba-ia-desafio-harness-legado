import express from 'express'
import cors from 'cors'
import { env } from '../config/env'
import { AppContainer } from '../container'
import { createHealthRoutes } from './routes/health'
import { createAuthRoutes } from './routes/auth'
import { createTicketRoutes } from './routes/tickets'
import { createAttachmentRoutes } from './routes/attachments'
import { createStatsRoutes } from './routes/stats'
import { errorHandler, notFoundHandler } from './errors'

export function createApp(deps: AppContainer) {
  const app = express()

  app.use(cors({ origin: env.CORS_ORIGIN }))
  app.use(express.json())

  app.use('/api/health', createHealthRoutes(deps.healthService))
  app.use('/api/auth', createAuthRoutes(deps.authService))
  app.use('/api/tickets', createTicketRoutes(deps.ticketService, deps.attachmentService))
  app.use('/api/attachments', createAttachmentRoutes(deps.attachmentService))
  app.use('/api/stats', createStatsRoutes(deps.statsService))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
