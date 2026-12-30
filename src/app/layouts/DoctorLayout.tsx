import { Outlet, useMatch, useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import PanelSubscriptionContent from "../features/plan-access/components/PanelSubscriptionContent";
import { useAuth } from "../features/auth/hooks/useAuth";
import { doctorChartPath, doctorPatientsPath } from "../features/auth/panelAccess";
import "./css/AdminLayout.css";

export default function DoctorLayout() {
  const { activeClinic, clinics, setActiveClinic } = useAuth();
  const navigate = useNavigate();
  const showAppointments = useMatch("/doctor/appointments");
  const chartDetail = useMatch(`${doctorChartPath}/:patientId`);
  const patientChart = useMatch("/patients/:patientId/odontograma");
  const doctorClinics = clinics.filter(({ role }) => role === "doctor");

  return (
    <div className="sidebar-layout admin-theme">
      <Sidebar role="doctor" name={activeClinic?.name} logo={activeClinic?.logo} />
      <main className={showAppointments ? "sidebar-content doctor-appointments" : "sidebar-content"}>
        {(doctorClinics.length > 1 || (!activeClinic && doctorClinics.length > 0)) && (
          <label className="panel-context-picker">
            Clínica activa
            <select
              value={activeClinic?.id ?? ""}
              onChange={(event) => {
                setActiveClinic(Number(event.target.value));
                if (patientChart) navigate(doctorPatientsPath);
                else if (chartDetail) navigate(doctorChartPath);
              }}
            >
              {!activeClinic && <option value="" disabled>Selecciona una clínica</option>}
              {doctorClinics.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </label>
        )}
        <PanelSubscriptionContent>
          <Outlet key={activeClinic?.id} />
        </PanelSubscriptionContent>
      </main>
    </div>
  );
}
