import { Outlet, useMatch, useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import PanelSubscriptionContent from "../features/plan-access/components/PanelSubscriptionContent";
import { useAuth } from "../features/auth/hooks/useAuth";
import { usePlanAccess } from "../features/plan-access/hooks/usePlanAccess";
import { doctorChartPath, doctorPatientsPath } from "../features/auth/panelAccess";
import { useDoctorAppointmentUpdates } from "../features/doctor/appointments/hooks/useDoctorAppointmentUpdates";
import "./css/AdminLayout.css";

export default function DoctorLayout() {
  const { activeClinic, clinics, setActiveClinic, user } = useAuth();
  const { data: access } = usePlanAccess();
  const appointmentsLiveStatus = useDoctorAppointmentUpdates(user?.id, access?.subscription_active ? activeClinic?.id : undefined);
  const navigate = useNavigate();
  const showAppointments = useMatch("/doctor/appointments");
  const chartDetail = useMatch(`${doctorChartPath}/:patientId`);
  const patientChart = useMatch("/patients/:patientId/odontograma");
  const doctorClinics = clinics.filter(({ role }) => role === "doctor");

  return (
    <div className="sidebar-layout admin-theme">
      <Sidebar role="doctor" name={activeClinic?.name} logo={activeClinic?.logo} />
      <main className={showAppointments ? "sidebar-content doctor-appointments" : "sidebar-content"}>
        {doctorClinics.length > 1 && (
          <label className="panel-context-picker">
            Clínica activa
            <select
              value={activeClinic?.id}
              onChange={(event) => {
                setActiveClinic(Number(event.target.value));
                if (patientChart) navigate(doctorPatientsPath);
                else if (chartDetail) navigate(doctorChartPath);
              }}
            >
              {doctorClinics.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </label>
        )}
        <PanelSubscriptionContent>
          <Outlet key={activeClinic?.id} context={appointmentsLiveStatus} />
        </PanelSubscriptionContent>
      </main>
    </div>
  );
}
