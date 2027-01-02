import { useState } from "react";

import type { AppointmentFormItem } from "../types/appointmentForm";
import type { ApiAppointmentOptions } from "../services/appointmentService";
import { formatCurrency } from "../utils/appointmentForm";
import type { ItemRow } from "../utils/appointmentForm";
import TreatmentPicker from "./TreatmentPicker";
import SectionHeading from "./SectionHeading";

const ITEM_LABELS: Record<string, string> = {
  treatment: "Tratamiento",
  product: "Producto",
  extra: "Cargo adicional",
};

interface Props {
  rows: ItemRow[];
  total: number;
  treatments: ApiAppointmentOptions["treatments"];
  readOnly: boolean;
  locked: boolean;
  onAdd: (item: AppointmentFormItem) => void;
  onRemove: (index: number) => void;
  onError: (message: string) => void;
  canRemove?: (item: AppointmentFormItem) => boolean;
  visit?: boolean;
  pageSize?: number;
}

export default function ItemsSection({
  rows,
  total,
  treatments,
  readOnly,
  locked,
  onAdd,
  onRemove,
  onError,
  canRemove,
  visit = false,
  pageSize,
}: Props) {
  const [showExtra, setShowExtra] = useState(false);
  const [extraDescription, setExtraDescription] = useState("");
  const [extraUnitPrice, setExtraUnitPrice] = useState("");
  const [page, setPage] = useState(0);
  const rowsPerPage = pageSize ? Math.max(1, Math.floor(pageSize)) : Math.max(1, rows.length);
  const pageCount = Math.max(1, Math.ceil(rows.length / rowsPerPage));
  const currentPage = Math.min(page, pageCount - 1);
  const firstRow = currentPage * rowsPerPage;
  const visibleRows = rows.slice(firstRow, firstRow + rowsPerPage);

  const available = treatments.filter((t) => t.is_active !== false);
  const hasUnavailable = rows.some(
    (r) => r.item.type === "treatment" && r.inactive,
  );

  const handleAddTreatment = (id: string) => {
    if (!id) return;
    const treatmentId = Number(id);

    if (!available.some((t) => Number(t.id) === treatmentId)) {
      onError("El tratamiento seleccionado no está disponible.");
      return;
    }
    onAdd({ type: "treatment", treatmentId, quantity: 1 });
    if (pageSize) setPage(Number.MAX_SAFE_INTEGER);
  };

  const handleAddExtra = () => {
    const description = extraDescription.trim();
    const unitPrice = Number(extraUnitPrice);

    if (!description) {
      onError("Escribe la descripción del cargo adicional.");
      return;
    }
    if (
      extraUnitPrice.trim() === "" ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0
    ) {
      onError("Ingresa un precio válido.");
      return;
    }

    onAdd({ type: "extra", description, quantity: 1, unitPrice });
    if (pageSize) setPage(Number.MAX_SAFE_INTEGER);
    setExtraDescription("");
    setExtraUnitPrice("");
    setShowExtra(false);
  };

  return (
    <section className="appt-section appt-section--items">
      <SectionHeading
        number={visit ? "03" : "04"}
        title={visit ? "Tratamientos y cargos" : "Conceptos de la cita"}
        description={visit ? "" : "Tratamientos y cargos adicionales."}
      >
        <span className="appt-items__count">{rows.length}</span>
      </SectionHeading>

      {!readOnly && (
        <>
          {visit ? (
            <TreatmentPicker treatments={available} disabled={locked} onAdd={handleAddTreatment} />
          ) : (
            <label className="appt-field">
              <span>Agregar tratamiento</span>
              <select
                value=""
                onChange={(e) => handleAddTreatment(e.target.value)}
                disabled={locked || available.length === 0}
              >
                <option value="">
                  {available.length === 0
                    ? "No hay tratamientos disponibles"
                    : "Selecciona un tratamiento..."}
                </option>
                {available.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {formatCurrency(Number(t.price))}
                  </option>
                ))}
              </select>
            </label>
          )}
          {visit && (
            <button className="visit-extra" type="button" aria-expanded={showExtra} disabled={locked}
              onClick={() => {
                setShowExtra(!showExtra);
                setExtraDescription("");
                setExtraUnitPrice("");
              }}>
              {showExtra ? "Cancelar cargo adicional" : "+ Agregar cargo adicional"}
            </button>
          )}
          {(!visit || showExtra) && <div className="appt-extra-box"
            onKeyDown={event => {
              if (visit && event.key === "Enter" && event.target instanceof HTMLInputElement) {
                event.preventDefault();
                handleAddExtra();
              }
            }}>
            <div className="appt-extra-box__heading">
              <strong>Cargo adicional</strong>
              <span>Materiales u otros conceptos.</span>
            </div>

            <div className="appt-extra-grid">
              <label className="appt-field">
                <span>Descripción</span>
                <input
                  type="text"
                  name={visit ? "extra-description" : undefined}
                  value={extraDescription}
                  onChange={(e) => setExtraDescription(e.target.value)}
                  placeholder="Ej. Material"
                  maxLength={255}
                  disabled={locked}
                />
              </label>

              <label className="appt-field">
                <span>Precio</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name={visit ? "extra-price" : undefined}
                  value={extraUnitPrice}
                  onChange={(e) => setExtraUnitPrice(e.target.value)}
                  placeholder="0.00"
                  disabled={locked}
                />
              </label>
            </div>

            <button
              type="button"
              className="appt-btn appt-btn--secondary appt-add-extra"
              onClick={handleAddExtra}
              disabled={locked}
            >
              + Agregar cargo
            </button>
          </div>}
        </>
      )}

      <div className="appt-items__list" aria-live={visit ? "polite" : undefined}>
        <div className="appt-items__list-header">
          <h4>Conceptos agregados</h4>
        </div>

        {rows.length === 0 ? (
          <div className="appt-items__empty">
            <span>+</span>
            <strong>Sin conceptos todavía</strong>
            <p>
              {readOnly
                ? "Esta cita no tiene conceptos registrados."
                : "Agrega un tratamiento o cargo adicional."}
            </p>
          </div>
        ) : (
          <div className="appt-items__table">
            {visibleRows.map(({ item, description, unitPrice, total, inactive }, i) => (
              <div
                className="appt-items__item"
                key={`${item.type}-${item.id ?? firstRow + i}`}
              >
                <div className="appt-items__item-info">
                  <strong title={description}>{description}</strong>

                  <div className="appt-items__item-meta">
                    <span
                      className={`appt-item-badge appt-item-badge--${
                        item.type === "treatment" ? "treatment" : "extra"
                      }`}
                    >
                      {ITEM_LABELS[item.type] ?? ITEM_LABELS.extra}
                    </span>
                    {visit && item.quantity > 1 && unitPrice !== null && (
                      <span>{item.quantity} × {formatCurrency(unitPrice)}</span>
                    )}
                    {inactive && (
                      <span className="appt-item-inactive">No disponible</span>
                    )}
                  </div>

                  {unitPrice === null && (
                    <span className="appt-item-warning">
                      Este tratamiento ya no está disponible.
                    </span>
                  )}
                </div>

                <strong className="appt-items__total">
                  {unitPrice === null
                    ? "—"
                      : formatCurrency(total)}
                </strong>

                {!readOnly && (!canRemove || canRemove(item)) && (
                  <button
                    type="button"
                    className="appt-items__remove"
                    onClick={() => onRemove(firstRow + i)}
                    disabled={locked}
                    aria-label={`Eliminar ${description}`}
                    title="Eliminar concepto"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {pageCount > 1 && (
          <nav className="appt-items__pagination" aria-label="Páginas de conceptos">
            <button type="button" className="appt-btn appt-btn--secondary" disabled={locked || currentPage === 0} onClick={() => setPage(currentPage - 1)} aria-label="Conceptos anteriores">‹</button>
            <span role="status" aria-live="polite">{currentPage + 1} / {pageCount}</span>
            <button type="button" className="appt-btn appt-btn--secondary" disabled={locked || currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)} aria-label="Conceptos siguientes">›</button>
          </nav>
        )}
      </div>

      {!visit && <div className="appt-items__summary">
        <div>
          <span>Total estimado</span>
          <small>
            {rows.length} {rows.length === 1 ? "concepto" : "conceptos"}
          </small>
        </div>
        <strong>{formatCurrency(total)}</strong>
      </div>}

      {hasUnavailable && (
        <p className="appt-inline-warning">
          Hay tratamientos que ya no están disponibles en el catálogo. Se
          conservarán como conceptos existentes.
        </p>
      )}
    </section>
  );
}
