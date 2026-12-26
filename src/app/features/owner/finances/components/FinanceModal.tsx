import { useEffect } from "react";
import type { ReactNode } from "react";
import "../css/Modals.css";

export default function FinanceModal({
  title,
  onClose,
  size = "md",
  children,
}: {
  title: string;
  onClose: () => void;
  size?: "md" | "lg" | "categories";
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  

  return (
    <div
      className="fin-modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`fin-modal fin-modal--${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className="fin-modal__title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
