import { useState } from "react";
import {Pencil, Trash2} from "lucide-react"
import type { ExpenseItem } from "../types/financeTypes";
import { money, today } from "../utils/financeUtils";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import "../css/ExpensesTable.css";


type Props = {
  expenses: ExpenseItem[];
  loading: boolean;
  search: string;
  status: string;
  onSearch: (v: string) => void;
  onStatus: (v: string) => void;
  onPay: (x: ExpenseItem) => void;
  onEdit: (x: ExpenseItem) => void;
  onDelete: (x: ExpenseItem) => void | Promise<void>;
};

export default function ExpensesTable({
  expenses, loading, search, status, onSearch, onStatus, onPay, onEdit, onDelete,
}: Props) {
  const now = today();
  const [toDelete, setToDelete] = useState<ExpenseItem | null>(null);

  const confirmDelete = async () => {
    if (!toDelete) return;
    await onDelete(toDelete);
    setToDelete(null);
  };

  return (
    <section className="fin-panel fin-panel--flush">
      <div className="fin-table__bar">
        <h2 className="fin-panel__title">Gastos del mes</h2>
        <div className="fin-toolbar">
          <input
            className="fin-input fin-input--search"
            placeholder="Buscar proveedor o descripción"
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
        <table className="fin-table">
          <thead>
            <tr>
              <th>Fecha</th><th>Descripción</th><th>Categoría</th><th>Clínica</th>
              <th className="is-right">Monto</th><th>Estado</th><th />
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
                    <span className="fin-table__main">{x.description}</span>
                    {x.supplier && <span className="fin-table__sub">{x.supplier}</span>}
                  </td>
                  <td data-label="Categoría">
                    <span className="fin-expense-category">
                    <i
                      className="fin-expense-category__dot"
                      style={{ backgroundColor: x.category?.color || "#94a3b8" }}
                    />
                    {x.category?.name}
                  </span>
                  </td>
                  <td data-label="Clínica">{x.clinic?.name ?? "General"}</td>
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
                    {x.status === "pending" && (
                      <button
                        type="button"
                        className="fin-link--paid"
                        onClick={() => onPay(x)}
                      >
                        Marcar pagado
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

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