import { apiFetch, getToken } from './client'
import { env } from '../config/env'
import type { Attachment, Reply, Ticket, TicketDetail, TicketPage } from '../types/ticket'

export type { Attachment, TicketDetail, TicketPage }

export function listTickets(status: string, page: number) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  params.set('page', String(page))
  return apiFetch<TicketPage>(`/tickets?${params}`)
}

export function getTicket(id: string) {
  return apiFetch<TicketDetail>(`/tickets/${id}`)
}

export function createTicket(title: string, description: string) {
  return apiFetch<Ticket>('/tickets', { method: 'POST', body: JSON.stringify({ title, description }) })
}

export function assignTicket(id: string) {
  return apiFetch<Ticket>(`/tickets/${id}/assign`, { method: 'POST' })
}

export function resolveTicket(id: string) {
  return apiFetch<Ticket>(`/tickets/${id}/resolve`, { method: 'POST' })
}

export function addReply(id: string, body: string) {
  return apiFetch<Reply>(`/tickets/${id}/replies`, { method: 'POST', body: JSON.stringify({ body }) })
}

export function suggestReply(id: string) {
  return apiFetch<{ suggestion: string }>(`/tickets/${id}/suggest-reply`, { method: 'POST' })
}

export async function uploadAttachment(id: string, file: File) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${env.VITE_API_URL}/api/tickets/${id}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: form,
  })
  const data: unknown = await res.json()
  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
        ? data.message
        : 'Falha no upload'
    throw new Error(message)
  }
  return data as Attachment
}
