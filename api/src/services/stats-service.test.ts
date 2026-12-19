import { beforeEach, describe, expect, it, vi } from 'vitest'

const groupBy = vi.fn()

vi.mock('../repositories/prisma', () => ({
  prisma: {
    ticket: {
      groupBy: (...args: unknown[]) => groupBy(...args),
    },
  },
}))

describe('StatsService', () => {
  beforeEach(() => {
    groupBy.mockReset()
  })

  it('agrega status, categoria e prioridade com zeros padrão', async () => {
    groupBy
      .mockResolvedValueOnce([{ status: 'open', _count: { _all: 2 } }])
      .mockResolvedValueOnce([{ category: 'billing', _count: { _all: 1 } }, { category: null, _count: { _all: 1 } }])
      .mockResolvedValueOnce([{ priority: 'urgent', _count: { _all: 1 } }, { priority: null, _count: { _all: 1 } }])

    const { StatsService } = await import('./stats-service')
    const service = new StatsService()
    await expect(service.summarize()).resolves.toEqual({
      byStatus: { open: 2, in_progress: 0, resolved: 0 },
      byCategory: { billing: 1, technical: 0, account: 0, other: 0, untriaged: 1 },
      byPriority: { low: 0, medium: 0, high: 0, urgent: 1, untriaged: 1 },
    })
  })
})
