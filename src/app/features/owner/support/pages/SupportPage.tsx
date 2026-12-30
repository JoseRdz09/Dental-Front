import { useState } from "react"
import toast from "react-hot-toast"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../../../auth/hooks/useAuth"
import { TicketForm } from "../components/TicketForm"
import { listTickets, readNotice } from "../services/supportApi"
import { kinds, statuses, type Ticket } from "../types/ticket"
import "../css/support.css"

export default function SupportPage() {
  const { activeOrganization, user } = useAuth()
  if (!activeOrganization || !user) return <p>Selecciona una organización para solicitar soporte.</p>
  return <SupportPanel key={user.id + "-" + activeOrganization.id} org={activeOrganization.id} user={user.id} />
}

function SupportPanel({ org, user }: { org: number, user: number }) {
  const [page, setPage] = useState(1)
  const client = useQueryClient()
  const key = ["support", user, org]
  function refresh() {
    void client.invalidateQueries({ queryKey: ["support-notices", user, org] })
    void client.invalidateQueries({ queryKey: key })
  }
  const read = useMutation({
    mutationFn: (ticket: Ticket) => readNotice(org, ticket),
    onSuccess: refresh,
    onError: () => toast.error("No se pudo marcar el aviso como leído."),
  })
  const { data, isError, isPending, isFetching } = useQuery({
    queryKey: [...key, page],
    staleTime: Infinity,
    queryFn: ({ signal }) => listTickets(org, page, signal),
  })

  return <section className="support-page">
    <h1>Soporte</h1>
    <p>Reporta una incidencia, solicita ayuda o propón una mejora.</p>
    <div className="support-columns">
      <TicketForm org={org} onCreated={() => {
        setPage(1)
        void client.invalidateQueries({ queryKey: key })
      }} />
      <section className="ticket-card">
        <header><h2>Mis solicitudes</h2><button disabled={isFetching} onClick={refresh}>Actualizar</button></header>
        {isPending && <p role="status">Cargando solicitudes…</p>}
        {isError && <p role="alert">No se pudieron consultar las solicitudes.</p>}
        {data?.total === 0 && <p>Aquí verás el estado y la respuesta de cada solicitud que envíes.</p>}
        {data?.data.map(ticket => <details key={ticket.id} onToggle={event => {
          if (event.currentTarget.open && ticket.owner_notice) read.mutate(ticket)
        }}>
          <summary>
            <small>#{ticket.id} · {kinds[ticket.type]} · {new Date(ticket.created_at).toLocaleDateString("es-MX")}</small>
            <span className={"ticket-state " + ticket.status}>{statuses[ticket.status]}</span>
            <strong>{ticket.subject}</strong>
            {ticket.owner_notice && <b className="owner-support-count">Nueva actualización</b>}
          </summary>
          <p><b>Sección</b> · {ticket.area}</p>
          {ticket.details !== ticket.subject && <p><b>Detalles</b><br />{ticket.details}</p>}
          {ticket.expected && <p><b>Resultado esperado</b><br />{ticket.expected}</p>}
          {ticket.response && <p className="ticket-reply"><b>Respuesta de soporte · {new Date(ticket.updated_at).toLocaleDateString("es-MX")}</b><br />{ticket.response}</p>}
        </details>)}
        {data && data.last_page > 1 && <nav aria-label="Páginas de solicitudes">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button>
          <span>{page} de {data.last_page}</span>
          <button disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>Siguiente</button>
        </nav>}
      </section>
    </div>
  </section>
}
