import { api } from "../../../../../lib/axios"
import type { Ticket, TicketPage } from "../types/ticket"

const path = (id: number) => `/api/organizations/${id}/support`

export async function listTickets(id: number, page: number, signal: AbortSignal) {
  return (await api.get<TicketPage>(path(id), { params: { page }, signal })).data
}

export async function getNotices(org: number, signal: AbortSignal) {
  return (await api.get<{ count: number, latest: Pick<Ticket, "id" | "owner_notice" | "status"> | null }>(
    `${path(org)}/notifications`, { signal }
  )).data
}

export function readNotice(org: number, ticket: Ticket) {
  return api.patch(`${path(org)}/${ticket.id}/read`, { notice: ticket.owner_notice })
}

export async function createTicket(id: number, form: FormData) {
  return (await api.post<{ id: number }>(path(id), Object.fromEntries(form))).data
}
