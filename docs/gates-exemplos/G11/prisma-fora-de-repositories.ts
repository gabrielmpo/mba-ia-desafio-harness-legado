import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function contarTickets(): Promise<number> {
  return prisma.ticket.count()
}
