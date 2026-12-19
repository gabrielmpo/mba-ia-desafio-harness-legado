import { prisma } from '../repositories/prisma'

export class HealthService {
  async checkDatabase() {
    await prisma.$queryRaw`SELECT 1`
  }
}
