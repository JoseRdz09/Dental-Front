
import { useEffect, useRef, useState } from "react";
import {
  Pencil,
  Trash2,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  X,
  Timer,
  DollarSign,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";

import type { useTreatments } from "../hooks/useTreatments";
import "../css/Treatments.css";

import type {
  Treatment,
  UpdateTreatmentPayload,
} from "../types/treatment";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

interface TreatmentsPageProps {
  treatmentList: ReturnType<typeof useTreatments>;
}

interface TreatmentForm {
  name: string;
  description: string;
  duration: string;
  price: string;
  is_active: boolean;
}

const INITIAL_FORM: TreatmentForm = {
  name: "",
  description: "",
  duration: "30",
  price: "0",
  is_active: true,
};

export default function TreatmentsPage({
  treatmentList,
}: TreatmentsPageProps) {
  const {
    treatments,
    pagination,
    searchTerm,
    setSearchTerm,
    setPage,
    fetching,
    isSearching,
    loading,
    error,
    updateTreatment,
    deleteTreatment,
    updating,
    deleting,
  } = treatmentList;

  const [selectedTreatment, setSelectedTreatment] =
    useState<Treatment | null>(null);

  const [form, setForm] = useState<TreatmentForm>(INITIAL_FORM);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const openEditModal = (treatment: Treatment) => {
    setSelectedTreatment(treatment);

    setForm({
      name: treatment.name,
      description: treatment.description ?? "",
      duration: String(treatment.duration),
      price: String(treatment.price),
      is_active: treatment.is_active,
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedTreatment(null);
    setForm(INITIAL_FORM);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedTreatment) return;

    const payload: UpdateTreatmentPayload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      duration: Number(form.duration),
      price: Number(form.price),
      is_active: form.is_active,
    };

    if (
      !payload.name ||
      !Number.isFinite(payload.duration) ||
      payload.duration! < 1 ||
      !Number.isFinite(payload.price) ||
      payload.price! < 0
    ) {
      toast.error("Ingresa información válida para el tratamiento.");
      return;
    }

    try {
      await updateTreatment({
        treatmentId: selectedTreatment.id,
        payload,
      });

      toast.success("Tratamiento actualizado correctamente.");
      closeModal();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el tratamiento."
      );
    }
  };

  const handleDelete = async (treatment: Treatment) => {
    const confirmed = window.confirm(
      `¿Deseas eliminar el tratamiento "${treatment.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(treatment.id);

    try {
      await deleteTreatment(treatment.id);
      toast.success("Tratamiento eliminado correctamente.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el tratamiento."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Search and responsive layout
  const tableRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ compact: false, columns: 1 });

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    tableRef.current?.scrollTo({ top: 0 });
  };

  const hasResults = treatments.length > 0;

  // Adapt the catalog to the available width; the list scrolls vertically.
  useEffect(() => {
    const table = tableRef.current;
    if (!table) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width } = entry.contentRect;
      const compact = width < 720;
      const columns = compact && width >= 520 ? 2 : 1;
      setLayout((previous) => previous.compact === compact && previous.columns === columns
        ? previous
        : { compact, columns });
    });

    observer.observe(table);
    return () => observer.disconnect();
  }, [loading, error, hasResults]);

  

  const formatPrice = (price: number | string) =>
    Number(price).toLocaleString("es-MX", {
      style: "currency",
      currency: "MXN",
    });

  // Loading
  if (loading) {
    return (
      <div className="treatments-loading">
        <LoadingScreen variant="section" />
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="treatments-error">
        <p>
          {error instanceof Error
            ? error.message
            : "No se pudieron cargar los tratamientos."}
        </p>
      </div>
    );
  }

  return (
    <div className="treatments" data-compact={layout.compact}>

      {/* Search */}
      <div className="treatments__toolbar">
        <div className="treatments__search">
          <Search size={18} />

          <input
            type="search"
            aria-label="Buscar tratamiento por nombre o descripción"
            placeholder="Buscar tratamiento por nombre o descripción..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />

          {searchTerm && (
            <button
              type="button"
              onClick={() => handleSearch("")}
              title="Limpiar búsqueda"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <span className="treatments__results">
          {fetching || isSearching ? "Consultando tratamientos..." : `${pagination?.total ?? 0} resultados`}
        </span>
      </div>

      
      {treatments.length === 0 ? (
        <section
          className="treatments__empty"
          aria-labelledby="treatments-search-empty-title"
        >
          <div className="treatments__empty-icon">
            <Search size={28} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 id="treatments-search-empty-title">No se encontraron tratamientos</h2>
          <p>Intenta buscar con otro nombre o descripción.</p>
          <button
            type="button"
            className="treatments-page__add-button"
            onClick={() => handleSearch("")}
          >
            Limpiar búsqueda
          </button>
        </section>
      ) : (
        <div className="treatments__table-container" aria-busy={fetching || isSearching}>
          <div className="treatments__table-scroll" ref={tableRef} tabIndex={0} role="region" aria-label="Lista de tratamientos desplazable">
            <table className="treatments__table" aria-label="Catálogo de tratamientos">
              <thead>
                <tr>
                  <th scope="col">Tratamiento</th>
                  <th scope="col">Duración</th>
                  <th scope="col">Precio</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="treatments__actions-header">
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody style={layout.compact ? { gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))` } : undefined}>
                {treatments.map((treatment) => (
                  <tr key={treatment.id}>
                    <td>
                      <div className="treatments__info">
                        <p className="treatments__name" title={treatment.name}>
                          {treatment.name}
                        </p>

                        <p className="treatments__detail" title={treatment.description ?? undefined}>
                          {treatment.description || "Sin descripción"}
                        </p>
                      </div>
                    </td>

                    <td data-label="Duración">
                      <div className="treatments__duration">
                        <Clock size={16} />
                        <span>{treatment.duration} min</span>
                      </div>
                    </td>

                    <td data-label="Precio">
                      <span className="treatments__price">
                        {formatPrice(treatment.price)}
                      </span>
                    </td>

                    <td data-label="Estado">
                      {treatment.is_active ? (
                        <span className="treatments__status treatments__status--active">
                          <CheckCircle size={13} />
                          Activo
                        </span>
                      ) : (
                        <span className="treatments__status treatments__status--inactive">
                          <XCircle size={13} />
                          Inactivo
                        </span>
                      )}
                    </td>

                    <td className="treatments__member-actions">
                      <div className="treatments__actions">
                        <button
                          type="button"
                          onClick={() => openEditModal(treatment)}
                          title="Editar tratamiento"
                          aria-label={`Editar ${treatment.name}`}
                          className="treatments__action_edit_button"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(treatment)}
                          disabled={
                            deletingId === treatment.id || deleting
                          }
                          title="Eliminar tratamiento"
                          aria-label={`Eliminar ${treatment.name}`}
                          className="treatments__action_delete_button"
                        >
                          {deletingId === treatment.id ? (
                            <Loader2 size={16} />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Catalog count */}
          <div className="treatments__footer">
            <p aria-live="polite">
              <strong>{pagination?.from ?? 0}–{pagination?.to ?? 0}</strong>
              {" de "}<strong>{pagination?.total ?? 0}</strong>{" tratamientos"}
            </p>
            {pagination && pagination.last_page > 1 && (
              <nav className="treatments__pagination" aria-label="Páginas de tratamientos">
                <button type="button" className="treatments__page-btn" aria-label="Página anterior" disabled={fetching || isSearching || pagination.current_page <= 1} onClick={() => { setPage(pagination.current_page - 1); tableRef.current?.scrollTo({ top: 0 }); }}>
                  <ChevronLeft size={17} />
                </button>
                <span>Página {pagination.current_page} de {pagination.last_page}</span>
                <button type="button" className="treatments__page-btn" aria-label="Página siguiente" disabled={fetching || isSearching || pagination.current_page >= pagination.last_page} onClick={() => { setPage(pagination.current_page + 1); tableRef.current?.scrollTo({ top: 0 }); }}>
                  <ChevronRight size={17} />
                </button>
              </nav>
            )}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isModalOpen && selectedTreatment && (
        <div className="treatment-modal-overlay">

          <div className="treatment-modal">

            {/* Modal Header */}
            <div className="treatment-modal__header">
              <div className="treatment-modal__heading">
                <div className="treatment-modal__icon">
                  <Pencil size={20} />
                </div>

                <div>
                  <h3 className="treatment-modal__title">
                    Editar tratamiento
                  </h3>

                  <p className="treatment-modal__subtitle">
                    Actualiza los datos del tratamiento.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={updating}
                className="treatment-modal__close"
                title="Cerrar"
                aria-label="Cerrar edición del tratamiento"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} className="treatment-form">

              {/* Name */}
              <div className="treatment-form__group">
                <label className="treatment-form__label">
                  Nombre del tratamiento
                </label>

                <input
                  type="text"
                  required
                  maxLength={255}
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Ej. Limpieza dental"
                  className="treatment-form__input"
                />
              </div>

              {/* Description */}
              <div className="treatment-form__group">
                <label className="treatment-form__label">
                  Descripción
                </label>

                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe el tratamiento..."
                  className="treatment-form__textarea"
                />
              </div>

              {/* Duration and Price */}
              <div className="treatment-form__row">

                <div className="treatment-form__group">
                  <label className="treatment-form__label">
                    <Timer size={15} />
                    Duración (min)
                  </label>

                  <input
                    type="number"
                    required
                    min="1"
                    value={form.duration}
                    onChange={(e) =>
                      setForm({ ...form, duration: e.target.value })
                    }
                    className="treatment-form__input"
                  />
                </div>

                <div className="treatment-form__group">
                  <label className="treatment-form__label">
                    <DollarSign size={15} />
                    Precio (MXN)
                  </label>

                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="treatment-form__input"
                  />
                </div>

              </div>

              {/* Active status */}
              <label className="treatment-form__active">
                <div>
                  <p className="treatment-form__active-title">
                    Tratamiento activo
                  </p>

                  <p className="treatment-form__active-description">
                    Permite utilizar este tratamiento en las citas.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      is_active: e.target.checked,
                    })
                  }
                  className="treatment-form__checkbox"
                />
              </label>

              {/* Modal Footer */}
              <div className="treatment-modal__footer">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={updating}
                  className="treatment-btn treatment-btn--cancel"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={updating}
                  className="treatment-btn treatment-btn--primary"
                >
                  {updating && (
                    <Loader2 size={16} />
                  )}

                  {updating ? "Guardando..." : "Guardar cambios"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
