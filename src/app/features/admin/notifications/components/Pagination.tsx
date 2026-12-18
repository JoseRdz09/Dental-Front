
import type { Meta } from '../types/NotificationsTypes';
import '../css/Pagination.css';

type Props = {
  meta: Meta | null;
  onChange: (page: number) => void;
};

export function Pagination({ meta, onChange }: Props) {
  if (!meta || meta.last_page <= 1) return null;

  const pages = Array.from(
    { length: meta.last_page },
    (_, index) => index + 1
  );

  return (
    <footer className="nt-pagination">

      <div className="nt-pagination__info">
        <span>Página</span>
        <strong>{meta.current_page}</strong>
        <span>de</span>
        <strong>{meta.last_page}</strong>
        <span className="nt-pagination__divider">·</span>
        <span>{meta.total} citas</span>
      </div>

      <nav
        className="nt-pagination__controls"
        aria-label="Paginación de notificaciones"
      >
        <button
          type="button"
          className="nt-pagination__button"
          disabled={meta.current_page <= 1}
          onClick={() => onChange(meta.current_page - 1)}
          aria-label="Página anterior"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            className={`nt-pagination__page ${
              meta.current_page === page
                ? 'nt-pagination__page--active'
                : ''
            }`}
            onClick={() => onChange(page)}
            disabled={meta.current_page === page}
            aria-label={`Ir a página ${page}`}
            aria-current={
              meta.current_page === page ? 'page' : undefined
            }
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          className="nt-pagination__button"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onChange(meta.current_page + 1)}
          aria-label="Página siguiente"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </nav>

    </footer>
  );
}
