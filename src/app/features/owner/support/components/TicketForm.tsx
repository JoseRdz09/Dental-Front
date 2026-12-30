import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { CircleAlert, Lightbulb, MessageCircleQuestion } from "lucide-react"
import toast from "react-hot-toast"
import { isAxiosError } from "axios"
import { createTicket } from "../services/supportApi"
import type { Ticket } from "../types/ticket"

const options = [
  { id: "incident", label: "Reportar falla", icon: CircleAlert, question: "¿Qué pasó?", example: "Ej. Al guardar una cita, la agenda se queda en blanco." },
  { id: "feature", label: "Nueva función", icon: Lightbulb, question: "¿Qué te gustaría agregar?", example: "Ej. Quiero descargar el corte de caja en Excel." },
  { id: "request", label: "Pedir ayuda", icon: MessageCircleQuestion, question: "¿Con qué necesitas ayuda?", example: "Ej. ¿Cómo agrego un dentista a otra clínica?" },
] as const

const areas = ["Dashboard", "Clínicas", "Equipo clínico", "Agenda", "Pacientes", "Tratamientos", "Inventario",
  "Gastos y finanzas", "Corte de caja", "Facturación", "WhatsApp", "Configuración", "Suscripción", "Otra"]

export function TicketForm({ org, onCreated }: { org: number, onCreated: () => void }) {
  const [type, setType] = useState<Ticket["type"]>("incident")
  const [details, setDetails] = useState("")
  const current = options.find(option => option.id === type) ?? options[0]
  const send = useMutation({
    mutationFn: (form: FormData) => createTicket(org, form),
    retry: false,
    onSuccess: ({ id }) => {
      toast.success("Solicitud #" + id + " enviada a soporte")
      onCreated()
    },
    onError: error => {
      toast.error(isAxiosError(error) && error.response?.status === 422
        ? "Revisa la descripción antes de enviarla."
        : "No se pudo enviar la solicitud. Inténtalo de nuevo.")
    },
  })

  return (
    <form className="ticket-card" onSubmit={event => {
      event.preventDefault()
      if (send.isPending || !details.trim()) return
      const form = event.currentTarget
      send.mutate(new FormData(form), { onSuccess: () => {
        form.reset()
        setDetails("")
        setType("incident")
      } })
    }}>
      <h2>¿Qué necesitas?</h2>
      <fieldset disabled={send.isPending}>
        <div className="ticket-options" role="group" aria-label="Tipo de solicitud">
          {options.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)}>
              <Icon size={20} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <input type="hidden" name="type" value={type} />
        <label>{current.question}
          <textarea name="details" required maxLength={5000} rows={4} value={details}
            onChange={event => setDetails(event.target.value)} placeholder={current.example} />
        </label>
        <label>Sección (opcional)
          <select name="area" defaultValue="">
            <option value="">General</option>
            {areas.map(area => <option key={area}>{area}</option>)}
          </select>
        </label>
        <small>Evita incluir datos de pacientes o contraseñas.</small>
        <button className="primary" disabled={!details.trim() || send.isPending}>
          {send.isPending ? "Enviando…" : "Enviar a soporte"}
        </button>
      </fieldset>
    </form>
  )
}
