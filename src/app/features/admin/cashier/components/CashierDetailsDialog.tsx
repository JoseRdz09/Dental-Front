import { useEffect, useId, useRef } from "react";
import toast from "react-hot-toast";
import AppToaster from "../../../../../assets/shared/components/AppToaster";
import { useCashierBreakdown } from "../hooks/useCashier";
import { cashierError } from "../services/cashierApi";
import type { CashierRegister } from "../types/cashier";
import { printCashierReceipt } from "../utils/printCashierReceipt";
import type { ReceiptFormat } from "../utils/printCashierReceipt";
import CashierReceipt from "./CashierReceipt";
import "../css/CashierReceipt.css";

interface Props {
  clinicId: number;
  clinicName: string;
  date: string;
  timezone: string;
  register: CashierRegister;
  onClose: () => void;
}

export default function CashierDetailsDialog({ clinicId, clinicName, date, timezone, register, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const toasterId = useId();
  const receipt = useRef<HTMLDivElement>(null);
  const cutId = register.cut?.id;
  const query = useCashierBreakdown(clinicId, date, register.operator_id, cutId);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      toast.removeAll(toasterId);
    };
  }, [toasterId]);

  function print(format: ReceiptFormat) {
    if (!receipt.current) return;
    try {
      printCashierReceipt(receipt.current, format, "Corte de caja " + cutId);
    } catch {
      toast.error("No se pudo abrir la impresión. Intenta nuevamente.", { toasterId });
    }
  }

  return (
    <dialog ref={dialog} className="cashier-dialog cashier-receipt-dialog" aria-labelledby="cashier-detail-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="cashier-card-heading">
        <h2 id="cashier-detail-title">Desglose de cobros</h2>
        <button type="button" onClick={onClose}>Cerrar</button>
      </header>
      {query.isPending && <p role="status">Cargando desglose…</p>}
      {query.isError && (
        <div>
          <p className="cashier-error" role="alert">{cashierError(query.error, "No se pudo consultar el desglose.")}</p>
          <button type="button" onClick={() => void query.refetch()}>Reintentar</button>
        </div>
      )}
      {query.data && !query.isError && (
        <>
          <div ref={receipt}>
            <CashierReceipt clinicName={clinicName} date={date} timezone={timezone} register={register} breakdown={query.data} />
          </div>
          {register.cut && (
            <footer className="cashier-actions cashier-print-actions">
              <button type="button" className="cashier-primary" onClick={() => print("letter")}>Imprimir o guardar PDF</button>
              <button type="button" onClick={() => print("thermal")}>Imprimir ticket de 80 mm</button>
            </footer>
          )}
        </>
      )}
      <AppToaster toasterId={toasterId} />
    </dialog>
  );
}
