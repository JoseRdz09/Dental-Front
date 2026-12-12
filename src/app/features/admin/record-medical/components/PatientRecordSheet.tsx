
import type { ReactNode } from "react";
import type {
  AppointmentStatus,
  PatientRecordData,
  PaymentMethod,
} from "../types/recordTypes.ts";
import "../css/PatientRecord.css";

type Row = [key: number, ...cells: ReactNode[]];

interface TableProps {
  title: string;
  head: string[];
  rows: Row[];
}

const STATUS: Record<AppointmentStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
};

const METHOD: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
};

const money = (v: number | string) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(v) || 0);

export default function PatientRecordSheet({
  clinic,
  patient,
  summary,
  appointments,
}: PatientRecordData) {
  const date = (iso: string, withTime = false) =>
    new Intl.DateTimeFormat("es-MX", {
      timeZone: clinic.timezone,
      dateStyle: "medium",
      ...(withTime ? { timeStyle: "short" as const } : {}),
    }).format(new Date(iso));

  // La fecha de nacimiento se formatea sin conversión de zona horaria.
  const birth = patient.birth_date?.split("-").reverse().join("/");

  const fields: [string, string | null | undefined][] = [
    ["Fecha de nacimiento", birth && `${birth} (${patient.age} años)`],
    ["Sexo", patient.gender],
    ["Teléfono", patient.phone],
    ["Dirección", patient.address],
    [
      "Contacto de emergencia",
      [
        patient.emergency_contact_name,
        patient.emergency_contact_phone,
      ]
        .filter(Boolean)
        .join(", "),
    ],
    ["Paciente desde", patient.created_at && date(patient.created_at)],
  ];

  const treatments = appointments
    .filter((a) => a.status === "completed")
    .flatMap((a) =>
      a.items.map((i) => ({
        ...i,
        date: a.start_at,
        dentist: a.dentist,
      }))
    );

  const payments = appointments.flatMap((a) =>
    a.payments.map((p) => ({
      ...p,
      concept: a.title,
    }))
  );

  return (
    <article className="exp-sheet">
      <header className="exp-header">
        <div>
          <p className="exp-clinic">{clinic.name}</p>
          <h1>Expediente clínico</h1>
        </div>

        <div className="exp-folio">
          <strong>{patient.record_clinical}</strong>
          <span>Emitido el {date(new Date().toISOString(), true)}</span>
        </div>
      </header>

      <section>
        <h2>
          {patient.first_name} {patient.last_name}
        </h2>

        <dl className="exp-fields">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "Sin registro"}</dd>
            </div>
          ))}
        </dl>

        {patient.notes && (
          <p className="exp-notes">
            <b>Notas del paciente:</b> {patient.notes}
          </p>
        )}
      </section>

      <dl className="exp-summary">
        <div>
          <dt>Citas registradas</dt>
          <dd>{summary.appointments}</dd>
        </div>
        <div>
          <dt>Citas completadas</dt>
          <dd>{summary.completed}</dd>
        </div>
        <div>
          <dt>Total cargado</dt>
          <dd>{money(summary.charged)}</dd>
        </div>
        <div>
          <dt>Pagado</dt>
          <dd>{money(summary.paid)}</dd>
        </div>
        <div>
          <dt>Saldo pendiente</dt>
          <dd>{money(summary.balance)}</dd>
        </div>
      </dl>

      <Table
        title="Tratamientos y conceptos realizados"
        head={["Fecha", "Concepto", "Dentista", "Cantidad", "Importe"]}
        rows={treatments.map(
          (t): Row => [
            t.id,
            date(t.date),
            t.description,
            t.dentist || "Sin asignar",
            Number(t.quantity),
            money(t.total),
          ]
        )}
      />

      <Table
        title="Historial de citas"
        head={["Fecha y hora", "Motivo y notas", "Dentista", "Estado"]}
        rows={appointments.map(
          (a): Row => [
            a.id,
            date(a.start_at, true),
            <>
              {a.title}
              {a.notes && <small>{a.notes}</small>}
            </>,
            a.dentist || "Sin asignar",
            STATUS[a.status] || a.status,
          ]
        )}
      />

      <Table
        title="Pagos"
        head={["Fecha", "Cita", "Método", "Referencia", "Monto"]}
        rows={payments.map(
          (p): Row => [
            p.id,
            p.date && date(p.date),
            p.concept,
            METHOD[p.method] || p.method,
            p.reference || "",
            money(p.amount),
          ]
        )}
      />

      <footer className="exp-signatures">
        <span>Firma del dentista</span>
        <span>Firma del paciente</span>
      </footer>

      <p className="exp-confidential">
        Documento confidencial. Contiene datos personales y de salud.
      </p>
    </article>
  );
}

function Table({ title, head, rows }: TableProps) {
  return (
    <section>
      <h3>{title}</h3>

      {rows.length === 0 ? (
        <p>Sin registros todavía.</p>
      ) : (
        <div className="exp-scroll">
          <table>
            <thead>
              <tr>
                {head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map(([key, ...cells]) => (
                <tr key={key}>
                  {cells.map((c, i) => (
                    <td key={i}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
