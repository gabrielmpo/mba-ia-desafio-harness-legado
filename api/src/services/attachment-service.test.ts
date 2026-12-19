import { describe, expect, it } from 'vitest'
import { DomainError } from '../domain/errors'
import { CurrentUser, Ticket, UploadedFile } from '../domain/ticket'
import { AttachmentRepository, NewAttachment } from '../repositories/attachment-repository'
import { AttachmentService } from './attachment-service'
import { TicketService } from './ticket-service'

function fakeTicketService(ticket: { id: string; customerId: string }) {
  return {
    getById: async (user: CurrentUser, id: string) => {
      if (id !== ticket.id || (user.role === 'customer' && user.id !== ticket.customerId)) {
        throw new DomainError('not_found', 'Chamado não encontrado')
      }
      return ticket as Ticket
    },
  } as unknown as TicketService
}

const fakeAttachments: AttachmentRepository = {
  create: async (data: NewAttachment) => ({ id: 'att1', createdAt: new Date(), ...data }),
  findById: async () => null,
}

const ticket = { id: 't1', customerId: 'c1' }

function uploadedFile(partial: Partial<UploadedFile> & Pick<UploadedFile, 'size' | 'mimetype' | 'originalname'>): UploadedFile {
  return {
    buffer: Buffer.from(''),
    ...partial,
  }
}

describe('AttachmentService', () => {
  const service = new AttachmentService(fakeAttachments, fakeTicketService(ticket))
  const owner: CurrentUser = { id: 'c1', role: 'customer' }

  it('exige arquivo', async () => {
    await expect(service.upload(owner, 't1', undefined)).rejects.toMatchObject({ code: 'validation_error' })
  })

  it('recusa arquivo maior que 5 MB', async () => {
    const file = uploadedFile({
      size: 5 * 1024 * 1024 + 1,
      mimetype: 'text/plain',
      originalname: 'a.txt',
    })
    await expect(service.upload(owner, 't1', file)).rejects.toMatchObject({ code: 'file_too_large' })
  })

  it('recusa tipo não suportado', async () => {
    const file = uploadedFile({
      size: 10,
      mimetype: 'image/gif',
      originalname: 'a.gif',
    })
    await expect(service.upload(owner, 't1', file)).rejects.toMatchObject({ code: 'unsupported_type' })
  })

  it('não deixa outro cliente enviar', async () => {
    const other: CurrentUser = { id: 'c2', role: 'customer' }
    await expect(service.upload(other, 't1', undefined)).rejects.toMatchObject({ code: 'not_found' })
  })
})
