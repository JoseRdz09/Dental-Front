export const statuses = { open: "Abierta", in_progress: "En proceso", resolved: "Resuelta" }
export const kinds = { incident: "Incidencia", request: "Petición", feature: "Nueva función" }

export interface Ticket {
  id: number
  owner_notice: string | null
  type: keyof typeof kinds
  area: string
  subject: string
  details: string
  expected: string
  status: keyof typeof statuses
  response: string | null
  created_at: string
  updated_at: string
}

export interface TicketPage {
  data: Ticket[]
  total: number
  last_page: number
}
