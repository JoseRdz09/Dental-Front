import type { QueryClient } from "@tanstack/react-query";
import type { AppointmentDetail, CalendarAppointment, PaymentSummary } from "../../appointments/services/appointmentService";
import type { PatientAccount } from "../services/patientAccountService";
import { appointmentKeys } from "../../appointments/queryKeys/appointmentKeys.ts";
import { patientAccountKeys } from "../../patients/queryKeys/patientAccountKeys.ts";

export async function applyPatientAccount(queryClient: QueryClient, clinicId: number, account: PatientAccount, canApply = () => true) {
  const balances = new Map(account.appointmentBalances.map((item) => [String(item.id), item]));
  await Promise.all([
    queryClient.cancelQueries({ queryKey: patientAccountKeys.account(clinicId, account.patientId) }),
    ...(balances.size ? [queryClient.cancelQueries({ queryKey: appointmentKeys.clinic(clinicId), type: "active" })] : []),
    ...[...balances.keys()].flatMap((id) => [
      queryClient.cancelQueries({ queryKey: appointmentKeys.detail(clinicId, id), type: "active" }),
      queryClient.cancelQueries({ queryKey: appointmentKeys.sync(clinicId, id) }),
    ]),
  ]);
  if (!canApply()) return;

  function patch<T extends CalendarAppointment>(appointment: T): T & Partial<PaymentSummary> {
    const balance = balances.get(appointment.id);
    if (!balance || appointment.patientId !== account.patientId) return appointment;
    return { ...appointment,
      total: balance.total, paidTotal: balance.paidTotal, balance: balance.balance,
      paymentStatus: balance.paidTotal <= 0 ? "unpaid" : balance.balance > 0 ? "partial" : "paid",
    };
  }

  queryClient.setQueryData(patientAccountKeys.account(clinicId, account.patientId), account);
  if (balances.size === 0) return;
  queryClient.setQueriesData<CalendarAppointment[]>({ queryKey: appointmentKeys.clinic(clinicId) },
    (list) => list?.map(patch));
  for (const id of balances.keys()) {
    queryClient.setQueryData<AppointmentDetail>(appointmentKeys.detail(clinicId, id),
      (appointment) => appointment ? patch(appointment) : undefined);
  }
  void queryClient.refetchQueries({
    queryKey: appointmentKeys.clinic(clinicId), type: "active",
    predicate: (query) => query.state.data === undefined,
  });
}

export async function invalidatePatientBilling(queryClient: QueryClient, clinicId: number, patientId: number) {
  const queryKey = patientAccountKeys.account(clinicId, patientId);
  await queryClient.cancelQueries({ queryKey });
  await Promise.all([
    queryClient.invalidateQueries({ queryKey }),
    queryClient.invalidateQueries({ queryKey: patientAccountKeys.receivables(clinicId) }),
  ]);
}
