import { PrismaClient, Role, TicketCategory, TicketPriority, TicketStatus, TriageStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function upsertUser(data: { name: string; email: string; password: string; role: Role }) {
  const passwordHash = await bcrypt.hash(data.password, 10)
  return prisma.user.upsert({
    where: { email: data.email },
    update: {
      name: data.name,
      passwordHash,
      role: data.role,
    },
    create: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
    },
  })
}

async function ensureTicket(params: {
  title: string
  description: string
  customerId: string
  assigneeId?: string
  status?: TicketStatus
  category?: TicketCategory
  priority?: TicketPriority
  triageStatus?: TriageStatus
  replies?: { authorId: string; body: string }[]
}) {
  const existing = await prisma.ticket.findFirst({
    where: { title: params.title, customerId: params.customerId },
  })
  if (existing) return existing

  return prisma.ticket.create({
    data: {
      title: params.title,
      description: params.description,
      customerId: params.customerId,
      assigneeId: params.assigneeId,
      status: params.status,
      category: params.category,
      priority: params.priority,
      triageStatus: params.triageStatus,
      replies: params.replies ? { create: params.replies } : undefined,
    },
  })
}

async function main() {
  const admin = await upsertUser({
    name: 'Admin',
    email: 'admin@balcao.dev',
    password: 'Admin@123',
    role: 'admin',
  })

  const agent = await upsertUser({
    name: 'Ana Atendente',
    email: 'agente@balcao.dev',
    password: 'Agente@123',
    role: 'agent',
  })

  const customer = await upsertUser({
    name: 'Carlos Cliente',
    email: 'cliente@balcao.dev',
    password: 'Cliente@123',
    role: 'customer',
  })

  await ensureTicket({
    title: 'Não consigo emitir a segunda via do boleto',
    description: 'Quando clico em segunda via aparece uma tela em branco. Preciso pagar até sexta.',
    customerId: customer.id,
  })

  await ensureTicket({
    title: 'Erro ao salvar o perfil',
    description: 'Ao alterar o telefone no perfil aparece a mensagem "erro inesperado".',
    status: 'in_progress',
    category: 'technical',
    priority: 'medium',
    triageStatus: 'done',
    customerId: customer.id,
    assigneeId: agent.id,
    replies: [{ authorId: agent.id, body: 'Oi, Carlos! Já estamos olhando o problema.' }],
  })

  await ensureTicket({
    title: 'Dúvida sobre troca de senha',
    description: 'Qual o tamanho mínimo de senha que o sistema aceita?',
    status: 'resolved',
    category: 'account',
    priority: 'low',
    triageStatus: 'done',
    customerId: customer.id,
    assigneeId: agent.id,
    replies: [
      { authorId: agent.id, body: 'A senha precisa ter pelo menos 8 caracteres.' },
      { authorId: customer.id, body: 'Obrigado!' },
    ],
  })

  console.log(`seed ok: ${admin.email}, ${agent.email}, ${customer.email}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
