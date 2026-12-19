import { beforeEach, describe, expect, it, vi } from 'vitest'

const queryRaw = vi.fn()

vi.mock('../repositories/prisma', () => ({
  prisma: {
    $queryRaw: (...args: unknown[]) => queryRaw(...args),
  },
}))

describe('HealthService', () => {
  beforeEach(() => {
    queryRaw.mockReset()
  })

  it('consulta o banco', async () => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }])
    const { HealthService } = await import('./health-service')
    const service = new HealthService()
    await expect(service.checkDatabase()).resolves.toBeUndefined()
    expect(queryRaw).toHaveBeenCalledOnce()
  })

  it('propaga falha do banco', async () => {
    queryRaw.mockRejectedValue(new Error('db down'))
    const { HealthService } = await import('./health-service')
    const service = new HealthService()
    await expect(service.checkDatabase()).rejects.toThrow('db down')
  })
})
