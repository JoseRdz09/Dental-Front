
import { Outlet } from "react-router-dom";

import Sidebar from "../../components/Sidebar";
import PanelSubscriptionContent from "../features/plan-access/components/PanelSubscriptionContent";
import { usePlanAccess } from "../features/plan-access/hooks/usePlanAccess";
import { useAuth } from "../features/auth/hooks/useAuth";
import PaymentUpdatesProvider from "../features/admin/payment/hooks/PaymentUpdatesProvider";
import AppointmentUpdatesProvider from "../features/admin/appointments/hooks/AppointmentUpdatesProvider";

import "./css/AdminLayout.css";

export default function AdminLayout() {
  const { activeClinic, clinics, setActiveClinic } = useAuth();
  const { data: planAccess } = usePlanAccess();
  const appointmentClinicId = planAccess?.subscription_active && planAccess.plan ? activeClinic?.id ?? null : null;
  const adminClinics = clinics.filter(({ role }) => role === "clinic_admin");

  return (
    <div className="sidebar-layout sidebar-layout--admin">
      <Sidebar
        role="clinic_admin"
        name={activeClinic?.name}
        logo={activeClinic?.logo}
      />

      <main className="sidebar-content">
        {(adminClinics.length > 1 || (!activeClinic && adminClinics.length > 0)) && (
          <label className="panel-context-picker">
            Clínica activa
            <select value={activeClinic?.id ?? ""} onChange={(event) => setActiveClinic(Number(event.target.value))}>
              {!activeClinic && <option value="" disabled>Selecciona una clínica</option>}
              {adminClinics.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        <AppointmentUpdatesProvider clinicId={appointmentClinicId}>
          <PanelSubscriptionContent>
            <PaymentUpdatesProvider key={activeClinic?.id} clinicId={activeClinic?.id ?? null}>
              <Outlet key={activeClinic?.id} />
            </PaymentUpdatesProvider>
          </PanelSubscriptionContent>
        </AppointmentUpdatesProvider>
      </main>
    </div>
  );
}
