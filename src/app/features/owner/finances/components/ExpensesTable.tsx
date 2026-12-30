import { useState } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
import type { ExpenseItem } from "../types/financeTypes";
import { money, today } from "../utils/financeUtils";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import "../css/ExpensesTable.css";


type Props = {
  expenses: ExpenseItem[];
  loading: boolean;
  page: number;
  total: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  search: string;
  status: string;
  onSearch: (v: string) => void;
  onStatus: (v: string) => void;
  onPay: (x: ExpenseItem) => void;
  paying: boolean;
  onEdit: (x: ExpenseItem) => void;
  onDelete: (x: ExpenseItem) => void | Promise<void>;
};

export default function ExpensesTable({
  expenses, loading, search, status, onSearch, onStatus, onPay, paying, onEdit, onDelete,
  page, total, pageCount, onPageChange,
}: Props) {
  const now = today();
  const [toDelete, setToDelete] = useState<ExpenseItem | null>(null);
  const start = (page - 1) * 15;

  const confirmDelete = async () => {
    if (!toDelete) return;
    await onDelete(toDelete);
    setToDelete(null);
  };

  return (
    <section className="fin-panel fin-panel--flush fin-expenses">
      <div className="fin-table__bar">
        <h2 className="fin-panel__title">Gastos del mes</h2>
        <div className="fin-toolbar">
          <input
            className="fin-input fin-input--search"
            placeholder="Buscar proveedor o descripción"
            type="search"
            aria-label="Buscar proveedor o descripción"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
          <select
            className="fin-input"
            value={status}
            onChange={(e) => onStatus(e.target.value)}
            aria-label="Estado"
          >
            <option value="">Todos</option>
            <option value="paid">Pagados</option>
            <option value="pending">Por pagar</option>
          </select>
        </div>
      </div>

      <div className="fin-table__wrap">
        <table className="fin-table" aria-label="Gastos del mes">
          <thead>
            <tr>
              <th scope="col">Fecha</th><th scope="col">Descripción</th><th scope="col">Categoría</th><th scope="col">Clínica</th>
              <th scope="col" className="is-right">Monto</th><th scope="col">Estado</th><th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {!loading && expenses.length === 0 && (
              <tr className="fin-table__empty">
                <td colSpan={7}>
                  No hay gastos con estos filtros. Usa “Agregar gasto” para registrar el primero.
                </td>
              </tr>
            )}

            {expenses.map((x) => {
              const overdue = x.status === "pending" && !!x.due_date && x.due_date < now;
              return (
                <tr key={x.id}>
                  <td data-label="Fecha" className="is-nowrap">{x.expense_date}</td>
                  <td data-label="Descripción">
                    <span className="fin-table__main" title={x.description}>{x.description}</span>
                    {x.supplier && <span className="fin-table__sub" title={x.supplier}>{x.supplier}</span>}
                  </td>
                  <td data-label="Categoría">
                    <span className="fin-expense-category" title={x.category?.name}>
                    <i
                      className="fin-expense-category__dot"
                      style={{ backgroundColor: x.category?.color || "#94a3b8" }}
                    />
                    {x.category?.name}
                  </span>
                  </td>
                  <td data-label="Clínica"><span className="fin-table__clinic" title={x.clinic?.name}>{x.clinic?.name ?? "General"}</span></td>
                  <td data-label="Monto" className="is-right is-num">{money(x.amount)}</td>
                  <td data-label="Estado">
                    {x.status === "paid" ? (
                      <span className="fin-badge fin-badge--paid">Pagado</span>
                    ) : (
                      <span className={`fin-badge fin-badge--${overdue ? "overdue" : "pending"}`}>
                        {overdue ? "Vencido" : "Vence"} {x.due_date}
                      </span>
                    )}
                  </td>
                  <td data-label="Acciones" className="fin-table__actions">
                    <div className="fin-table__action-buttons">
                    {x.status === "pending" && (
                      <button
                        type="button"
                        className="fin-link--paid"
                        disabled={paying}
                        onClick={() => onPay(x)}
                        aria-label={`Marcar pagado: ${x.description}`}
                        title="Marcar pagado"
                      >
                        <Check size={14} aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      className="fin-link--edit"
                      onClick={() => onEdit(x)}
                      aria-label="Editar gasto"
                      title="Editar"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="fin-link--delete"
                      onClick={() => setToDelete(x)}
                      aria-label="Eliminar gasto"
                      title="Eliminar"
                    >
                      <Trash2 size={16} />
                    </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {total > 0 && (
        <nav className="fin-pagination" aria-label="Páginas de gastos">
          <span aria-live="polite">{start + 1}–{Math.min(start + expenses.length, total)} de {total}</span>
          <div>
            <button type="button" disabled={loading || page === 1} onClick={() => onPageChange(page - 1)}>Anterior</button>
            <span aria-live="polite">{page} / {pageCount}</span>
            <button type="button" disabled={loading || page >= pageCount} onClick={() => onPageChange(page + 1)}>Siguiente</button>
          </div>
        </nav>
      )}

      {toDelete && (
        <ConfirmDeleteModal
          expense={toDelete}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </section>
  );
}
