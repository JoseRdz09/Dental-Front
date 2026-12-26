import { useState } from "react";

// La p?gina puede crecer y tener scroll sin cambiar la cantidad de registros.
export function useFinancePagination(count: number, pageSize: number) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const currentPage = Math.min(page, pageCount);

  return {
    pageSize,
    currentPage,
    pageCount,
    start: (currentPage - 1) * pageSize,
    setPage,
  };
}
