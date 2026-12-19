export type TicketStatus = 'open' | 'in_progress' | 'resolved'

export type TicketCategory = 'billing' | 'technical' | 'account' | 'other'

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export type TriageStatus = 'pending' | 'done' | 'failed'

export type Ticket = {
  id: string
  title: string
  description: string
  status: TicketStatus
  category: TicketCategory | null
  priority: TicketPriority | null
  triageStatus: TriageStatus
  customerId: string
  assigneeId: string | null
  createdAt: string
  updatedAt: string
}

export type Reply = {
  id: string
  ticketId: string
  authorId: string
  body: string
  createdAt: string
  author: { id: string; name: string; role: string }
}

export type Attachment = {
  id: string
  ticketId: string
  originalName: string
  mimeType: string
  sizeBytes: number
  createdAt: string
}

export type TicketDetail = Ticket & { replies: Reply[]; attachments: Attachment[] }

export type TicketPage = {
  items: Ticket[]
  page: number
  pageSize: number
  total: number
}
