import type { Meta } from '../types/NotificationsTypes';

type Props = { meta: Meta | null; onChange: (page: number) => void };

const BTN = 'rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-50 disabled:opacity-40';

export function Pagination({ meta, onChange }: Props) {
  if (!meta || meta.last_page <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-sm text-gray-600">
      <span>
        Página {meta.current_page} de {meta.last_page} · {meta.total} citas
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={meta.current_page <= 1}
          onClick={() => onChange(meta.current_page - 1)}
          className={BTN}
        >
          Anterior
        </button>
        <button
          type="button"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onChange(meta.current_page + 1)}
          className={BTN}
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}
