import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Activity, ClipboardList, FileText, Grid2X2, MousePointer2, RotateCcw, Save, UserRound } from "lucide-react";
import ToothDiagram from "./ToothDiagram";
import { useSaveOdontogram } from "../hooks/useOdontogram";
import { arches, dentitions, findings, positions, surfaceFindings, wholeFindings } from "../constants/dentalChart";
import { getPositionLabel, getToothType } from "../utils/dentalChartUtils";
import type { Chart, Dentition, Finding, Odontogram, PatientOdontogram, Position } from "../types/dentalChartType";

function toChart(findings: Odontogram["findings"]): Chart {
  const chart: Chart = {};
  for (const { tooth, position, finding } of findings) {
    (chart[tooth] ??= {})[position] = finding;
  }
  return chart;
}

interface DentalChartEditorProps {
  userId: number;
  record: PatientOdontogram;
  reload: () => Promise<void>;
}

interface Draft {
  version: number;
  chart: Chart;
  notes: string;
}

export default function DentalChartEditor({ userId, record, reload }: DentalChartEditorProps) {
  const { patient } = record;
  const [dentition, setDentition] = useState<Dentition>("permanent");
  const [tooth, setTooth] = useState(11);
  const [position, setPosition] = useState<Position>("tooth");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reloading, setReloading] = useState(false);
  const [reloadFailed, setReloadFailed] = useState(false);
  const save = useSaveOdontogram(userId, patient.id);
  const savedChart = useMemo(() => toChart(record.findings), [record.findings]);
  const saved = { version: record.version, chart: savedChart, notes: record.notes ?? "" };
  const { chart, notes, version } = draft ?? saved;
  const dirty = draft !== null;
  const conflict = axios.isAxiosError(save.error) && save.error.response?.status === 409;
  const busy = save.isPending || reloading;
  const selectedArch = arches[dentition];
  const teeth = [...selectedArch.upper.flat(), ...selectedArch.lower.flat()];
  const markedCount = teeth.filter((number) => chart[number]).length;
  const marks = chart[tooth];
  const currentFinding = marks?.[position];
  const options = position === "tooth" ? wholeFindings : surfaceFindings;
  const initials = `${patient.first_name?.trim().charAt(0) ?? ""}${patient.last_name?.trim().charAt(0) ?? ""}`.toUpperCase();

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function selectTooth(number: number) {
    setTooth(number);
    setPosition("tooth");
  }

  function updateFinding(finding?: Finding) {
    if (finding === currentFinding) return;
    setDraft((previous) => {
      const current = previous ?? saved;
      const next = { ...current.chart };
      const nextMarks = { ...next[tooth] };

      if (finding) {
        nextMarks[position] = finding;
      } else {
        delete nextMarks[position];
      }

      if (Object.keys(nextMarks).length) {
        next[tooth] = nextMarks;
      } else {
        delete next[tooth];
      }
      return { ...current, chart: next };
    });
  }

  function saveChart() {
    const marks: Odontogram["findings"] = [];
    for (const [number, toothMarks] of Object.entries(chart)) {
      for (const zone of positions) {
        const finding = toothMarks?.[zone];
        if (finding) marks.push({ tooth: Number(number), position: zone, finding });
      }
    }
    save.mutate({ version, notes, findings: marks }, { onSuccess: () => setDraft(null) });
  }

  async function reloadChart() {
    setReloading(true);
    setReloadFailed(false);
    try {
      await reload();
      setDraft(null);
      save.reset();
    } catch {
      setReloadFailed(true);
    } finally {
      setReloading(false);
    }
  }

  return (
    <>
      <header className="dc-hero">
        <div className="dc-hero__heading">
          <span className="dc-hero__icon"><Activity size={26} aria-hidden="true" /></span>
          <div>
            <h1>Odontograma digital</h1>
            <p>Evaluación dental por pieza y superficie</p>
          </div>
        </div>
        <span className="dc-hero__status" role="status">
          <span /> {dirty ? "Cambios sin guardar" : version > 0 ? "Odontograma guardado" : "Sin registro previo"}
        </span>
      </header>

      <section className="dc-patient" aria-label="Datos del paciente">
        <span className="dc-patient__avatar" aria-hidden="true">
          {initials || <UserRound size={19} />}
        </span>
        <div className="dc-patient__name">
          <span>Paciente</span>
          <strong>{patient.first_name} {patient.last_name}</strong>
        </div>
        <div className="dc-patient__record">
          <FileText size={18} aria-hidden="true" />
          <div>
            <span>Expediente</span>
            <strong>{patient.record_clinical || "Sin folio"}</strong>
          </div>
        </div>
      </section>

      <div className="dc-workspace">
        <section className="dc-card dc-map" aria-labelledby="dc-map-title">
          <div className="dc-card__header">
            <div>
              <h2 id="dc-map-title"><Grid2X2 size={19} aria-hidden="true" /> Mapa dental</h2>
              <p>Numeración FDI · {teeth.length} piezas</p>
            </div>
            <div className="dc-switch" role="group" aria-label="Tipo de dentición">
              {dentitions.map(({ id, label, firstTooth }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={dentition === id}
                  onClick={() => {
                    if (dentition === id) return;
                    setDentition(id);
                    selectTooth(firstTooth);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="dc-map__scroll" tabIndex={0} role="region" aria-label="Mapa dental desplazable">
            <div className={`dc-board dc-board--${dentition}`}>
              <div className="dc-board__sides">
                <span>Derecha del paciente</span>
                <span>Izquierda del paciente</span>
              </div>
              {(["upper", "lower"] as const).map((arch) => (
                <div className="dc-arch" key={arch}>
                  <h3>{arch === "upper" ? "Arcada superior" : "Arcada inferior"}</h3>
                  <div className="dc-arch__row">
                    {selectedArch[arch].map((quadrant) => (
                      <div className="dc-quadrant" key={quadrant[0]}>
                        {quadrant.map((number) => (
                          <ToothDiagram
                            key={number}
                            tooth={number}
                            marks={chart[number]}
                            selected={tooth === number}
                            onSelect={() => selectTooth(number)}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="dc-map__footer">
            <span><MousePointer2 size={15} aria-hidden="true" /> Selecciona una pieza para editarla.</span>
            <strong aria-live="polite">{markedCount} de {teeth.length} piezas con hallazgos</strong>
          </div>
          <ul className="dc-legend" aria-label="Leyenda de hallazgos">
            {Object.entries(findings).map(([id, label]) => (
              <li key={id}><span className="dc-swatch" data-finding={id} />{label}</li>
            ))}
          </ul>
        </section>

        <section className="dc-card dc-inspector" aria-labelledby="dc-tooth-title">
          <div className="dc-inspector__heading">
            <span className="dc-inspector__number">{tooth}</span>
            <div>
              <h2 id="dc-tooth-title">Pieza {tooth}</h2>
              <p>{getToothType(tooth)}</p>
            </div>
          </div>

          <fieldset className="dc-fieldset">
            <legend>Zona de la pieza</legend>
            <div className="dc-positions">
              {positions.map((zone) => (
                <button key={zone} type="button" aria-pressed={position === zone} onClick={() => setPosition(zone)}>
                  {getPositionLabel(zone, tooth)}
                  {marks?.[zone] && <span className="dc-swatch" data-finding={marks[zone]} />}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="dc-fieldset" disabled={busy}>
            <legend>Hallazgo</legend>
            <div className="dc-options">
              {options.map((id) => (
                <button key={id} type="button" aria-pressed={currentFinding === id} onClick={() => updateFinding(id)}>
                  <span className="dc-swatch" data-finding={id} />
                  {findings[id]}
                </button>
              ))}
            </div>
            <button className="dc-clear" type="button" disabled={!currentFinding} onClick={() => updateFinding()}>
              <RotateCcw size={15} aria-hidden="true" /> Quitar hallazgo de la zona
            </button>
          </fieldset>
        </section>
      </div>

      <section className="dc-card dc-notes">
        <label htmlFor="dc-notes"><ClipboardList size={19} aria-hidden="true" /> Observaciones clínicas</label>
        <textarea
          id="dc-notes"
          rows={3}
          maxLength={5000}
          disabled={busy}
          value={notes}
          onChange={(event) => {
            const notes = event.target.value;
            setDraft((previous) => ({ ...(previous ?? saved), notes }));
          }}
          placeholder="Escribe las observaciones de la evaluación…"
        />
        <div className="dc-save">
          <button type="button" disabled={!dirty || busy || conflict} onClick={saveChart}>
            <Save size={17} aria-hidden="true" /> {save.isPending ? "Guardando…" : "Guardar odontograma"}
          </button>
          {save.isError && (
            <p role="alert">{conflict ? "Ya hay una versión más reciente del odontograma." : "No se pudieron guardar los cambios. Intenta nuevamente."}</p>
          )}
          {conflict && (
            <button type="button" disabled={busy} onClick={() => void reloadChart()}>
              Descartar cambios y cargar la última versión
            </button>
          )}
          {reloadFailed && <p role="alert">No se pudo cargar la última versión. Tus cambios siguen en esta vista.</p>}
        </div>
      </section>
    </>
  );
}
