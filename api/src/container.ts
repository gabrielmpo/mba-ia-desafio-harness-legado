import { attachmentRepository } from './repositories/attachment-repository'
import { replyRepository } from './repositories/reply-repository'
import { ticketRepository } from './repositories/ticket-repository'
import { userRepository } from './repositories/user-repository'
import { AttachmentService } from './services/attachment-service'
import { AuthService } from './services/auth-service'
import { HealthService } from './services/health-service'
import { StatsService } from './services/stats-service'
import { TicketService } from './services/ticket-service'

export function createContainer() {
  const ticketService = new TicketService(ticketRepository, replyRepository, userRepository)
  const attachmentService = new AttachmentService(attachmentRepository, ticketService)
  const authService = new AuthService(userRepository)
  const healthService = new HealthService()
  const statsService = new StatsService()

  return {
    ticketService,
    attachmentService,
    authService,
    healthService,
    statsService,
  }
}

export type AppContainer = ReturnType<typeof createContainer>
