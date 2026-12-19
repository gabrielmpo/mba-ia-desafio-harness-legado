import { Router } from 'express'
import { requireAuth, requireRole } from '../middlewares/auth'
import { StatsService } from '../../services/stats-service'

export function createStatsRoutes(statsService: StatsService) {
  const router = Router()

  router.get('/', requireAuth, requireRole('admin'), async (_req, res, next) => {
    try {
      const stats = await statsService.summarize()
      res.json(stats)
    } catch (err) {
      next(err)
    }
  })

  return router
}
