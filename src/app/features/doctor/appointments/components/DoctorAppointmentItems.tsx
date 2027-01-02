import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import ItemsSection from "../../../admin/appointments/components/ItemsSection";
import { isLockedStatus } from "../../../admin/appointments/constants/Appointmentstatus";
import { appointmentKeys } from "../../../admin/appointments/queryKeys/appointmentKeys";
import {
  addDoctorAppointmentItems,
  getDoctorAppointmentDetail,
  getDoctorAppointmentOptions,
  mapFormItemToPayload,
} from "../../../admin/appointments/services/appointmentService";
import type { AppointmentFormItem } from "../../../admin/appointments/types/appointmentForm";
import { appointmentItemsToFormItems } from "../../../admin/appointments/utils/Datetime";
import { buildItemRows, getAppointmentError, getEstimatedTotal } from "../../../admin/appointments/utils/appointmentForm";
import { useAuth } from "../../../auth/hooks/useAuth";
import { useOutletContext } from "react-router-dom";
import { doctorAppointmentDetailsKey, doctorAppointmentsKey, doctorReadPolicy, type AppointmentsLiveStatus } from "../hooks/doctorAppointmentStream";
import "../../../admin/appointments/css/Appointmentformmodal.css";

export default function DoctorAppointmentItems({ appointmentId }: { appointmentId: string }) {
  const { activeClinic, user } = useAuth();
  const clinicId = activeClinic?.id;
  const liveStatus = useOutletContext<AppointmentsLiveStatus>();
  const queryClient = useQueryClient();
  const [pendingItems, setPendingItems] = useState<AppointmentFormItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const detailKey = [...doctorAppointmentDetailsKey(user?.id, clinicId), appointmentId] as const;
  const detail = useQuery({
    queryKey: detailKey,
    queryFn: ({ signal }) => getDoctorAppointmentDetail(appointmentId, { signal }),
    ...doctorReadPolicy(liveStatus, Boolean(user && clinicId)),
    refetchOnWindowFocus: (query) => !query.state.error,
    retry: false,
  });
  const options = useQuery({
    queryKey: ["doctor-appointment-options", user?.id, clinicId],
    queryFn: ({ signal }) => getDoctorAppointmentOptions(clinicId!, { signal }),
    enabled: Boolean(clinicId && user),
    staleTime: 60_000,
    retry: false,
  });
  const save = useMutation({
    mutationFn: (items: AppointmentFormItem[]) =>
      addDoctorAppointmentItems(appointmentId, items.map(mapFormItemToPayload)),
    retry: false,
    onSuccess: async (updated) => {
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, updated);
      setPendingItems([]);
      setError(null);
      toast.success("Conceptos agregados correctamente.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: doctorAppointmentsKey(user?.id, clinicId) }),
        queryClient.invalidateQueries({ queryKey: appointmentKeys.clinic(clinicId ?? null) }),
        queryClient.invalidateQueries({ queryKey: appointmentKeys.detail(clinicId ?? null, appointmentId) }),
      ]);
    },
    onError: (err) => {
      setError(getAppointmentError(err));
      void queryClient.invalidateQueries({ queryKey: detailKey });
    },
  });

  if (detail.isPending || options.isPending) {
    return <p role="status">Cargando conceptos de la cita…</p>;
  }
  if (detail.isError || options.isError) {
    return (
      <div className="doctor-appointments__notice doctor-appointments__notice--error" role="alert">
        <p>{getAppointmentError(detail.error ?? options.error)}</p>
        <button type="button" onClick={() => { void detail.refetch(); void options.refetch(); }}>Reintentar</button>
      </div>
    );
  }

  const savedItems = appointmentItemsToFormItems(detail.data.items);
  const rows = buildItemRows([...savedItems, ...pendingItems], options.data.treatments);
  const readOnly = isLockedStatus(detail.data.status);
  const locked = save.isPending || detail.isFetching;

  const handleSave = async () => {
    if (submitting.current || locked || readOnly || pendingItems.length === 0) return;
    submitting.current = true;
    setError(null);
    try {
      await save.mutateAsync(pendingItems);
    } catch {
      // The mutation keeps the pending concepts and displays the API error.
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="doctor-appointment-items">
      <ItemsSection
        rows={rows}
        pageSize={2}
        total={getEstimatedTotal(rows)}
        treatments={options.data.treatments}
        readOnly={readOnly}
        locked={locked}
        canRemove={(item) => item.id === undefined}
        onAdd={(item) => {
          if (pendingItems.length >= 50) {
            setError("Puedes guardar hasta 50 conceptos nuevos a la vez.");
            return;
          }
          setError(null);
          setPendingItems((current) => [...current, item]);
        }}
        onRemove={(index) => {
          setError(null);
          setPendingItems((current) => current.filter((_, i) => i !== index - savedItems.length));
        }}
        onError={setError}
      />
      {error && <p className="doctor-appointments__notice doctor-appointments__notice--error" role="alert">{error}</p>}
      {readOnly ? (
        <p className="appt-inline-warning">Esta cita está cerrada y sus conceptos son de solo lectura.</p>
      ) : (
        <button type="button" className="appt-btn appt-btn--primary doctor-appointment-items__save" disabled={locked || pendingItems.length === 0} onClick={() => void handleSave()}>
          {save.isPending ? "Guardando…" : `Guardar conceptos nuevos (${pendingItems.length})`}
        </button>
      )}
    </div>
  );
}
