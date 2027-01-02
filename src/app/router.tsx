import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { Navigate, Route, Routes, useMatch } from "react-router-dom";
import LoadingScreen from "../assets/shared/components/LoadingScreen";
import ProtectedRoute from "../components/ProtectedRoute.tsx";
import PlanModuleRoute from "./features/plan-access/components/PlanModuleRoute";
import { AuthProvider } from "../app/features/auth/AuthContext.tsx";
import { PlanAccessProvider } from "./features/plan-access/providers/PlanAccessProvider";

import LoginPage from "../app/features/auth/pages/LoginPage.tsx";
import SupportPage from "./features/owner/support/pages/SupportPage";
import OwnerDashboard from "./features/owner/dashboard-owner/pages/Dashboard-Owner.tsx";
import AdminLayout from "../app/layouts/AdminLayout.tsx";
import OwnerLayout from "./layouts/OwnerLayout.tsx";
import DoctorLayout from "./layouts/DoctorLayout.tsx";
import { doctorChartPath, doctorPatientsPath, doctorTreatmentFollowupPath, ownerSettingsPath, ownerSupportPath, panelHome } from "./features/auth/panelAccess";

const PatientsPage = lazy(() => import("../app/features/admin/patients/page/PatientsPage.tsx"));
const SettingsPage = lazy(() => import("../app/features/settings/pages/SettingsPage.tsx"));
const ClinicsPage = lazy(() => import("./features/owner/clinics/pages/ClinicsPage.tsx"));
const Clinicalteam = lazy(() => import("./features/owner/clinical-team/pages/ClinicalteamPage.tsx"));
const BillingPage = lazy(() => import("./features/owner/Billing/pages/BillingPage.tsx"));
const TreatmentsPage = lazy(() => import("./features/owner/treatments/pages/TreatmentsPage.tsx"));
const PaymentsPage = lazy(() => import("./features/admin/payment/pages/PaymentsPage.tsx"));
const CashierPage = lazy(() => import("./features/admin/cashier/pages/CashierPage"));
const FinancesPage = lazy(() => import("./features/owner/finances/pages/FinancesPage.tsx"));
const NotificatiosnPage = lazy(() => import("./features/admin/notifications/pages/NotificationsPage.tsx"));
const FolloUpPage = lazy(() => import("./features/admin/follow-up/pages/FollowUpPage.tsx"));
const InventoryPage = lazy(() => import("./features/owner/inventory/pages/InventoryPage.tsx"));
const WhatsAppTemplatesPage = lazy(() => import("./features/owner/watsApp-templates/pages/WhatsAppTemplatesPage.tsx"));
const PrescriptionPage = lazy(() => import("./features/doctor/prescription/pages/PrescriptionPage.tsx"));
const DentalChartPage = lazy(() => import("./features/doctor/dental-chart/pages/DentalChartPage.tsx"));

const loadDashboard = () => import("./features/admin/dashboard/DashboardPage.tsx");
const loadDoctorAppointments = () => import("./features/doctor/appointments/pages/DoctorAppointmentsPage.tsx");
const TreatmentFollowupPage = lazy(() => import("./features/doctor/prescription/pages/TreatmentFollowupPage.tsx"));

// Load only the route code in parallel with session and plan checks. A resolved
// module can render immediately inside the protected layout without suspending.
function useAgendaPage(active: boolean, load: () => Promise<{ default: ComponentType }>) {
  const [page, setPage] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!active || page || failed) return;
    let disposed = false;
    void load().then((module) => {
      if (!disposed) setPage(() => module.default);
    }).catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => { disposed = true; };
  }, [active, failed, load, page]);

  if (page) {
    const Page = page;
    return <Page />;
  }
  if (failed) return <button type="button" onClick={() => setFailed(false)}>Reintentar carga de agenda</button>;
  return <LoadingScreen variant="section" />;
}

export default function AppRouter() {
  const dashboard = useAgendaPage(Boolean(useMatch("/dashboard")), loadDashboard);
  const doctorAgenda = useAgendaPage(Boolean(useMatch(panelHome.doctor)), loadDoctorAppointments);

  return (
    <AuthProvider>
      <PlanAccessProvider>
        <Routes>
        {/* Login público */}
        <Route path="/login" element={<LoginPage />} />

        {/* Panel del dueño de la organización */}
        <Route element={<ProtectedRoute allowedRole="owner" />}>
          <Route element={<OwnerLayout />}>
            <Route
              path="/owner-dashboard"
              element={<OwnerDashboard />}
            />
            <Route path="/clinics" element={<ClinicsPage />} />
            <Route path="/team" element={<Clinicalteam />} />
            <Route path="/finances" element={<PlanModuleRoute module="finance"><FinancesPage /></PlanModuleRoute>} />
            <Route path="/owner-cashier" element={<CashierPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/treatments" element={<TreatmentsPage />} />
            <Route path="/inventory" element={<PlanModuleRoute module="inventory"><InventoryPage /></PlanModuleRoute>} />
            <Route path="/whatsapptamplates" element={<PlanModuleRoute module="whatsapp"><WhatsAppTemplatesPage /></PlanModuleRoute>} />
            <Route path={ownerSupportPath} element={<SupportPage />} />
            <Route path={ownerSettingsPath} element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Panel del administrador de clínica */}
        <Route element={<ProtectedRoute allowedRole="clinic_admin" />}>
          <Route element={<AdminLayout />}>
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<LoadingScreen variant="section" />}>
                  {dashboard}
                </Suspense>
              }
            />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/payments" element={<PaymentsPage/>} />
            <Route path="/cashier" element={<CashierPage />} />
            <Route path="/FollowUp" element={<PlanModuleRoute module="followups"><FolloUpPage /></PlanModuleRoute>} />
            <Route path="/msjnotifications" element={<PlanModuleRoute module="notifications"><NotificatiosnPage /></PlanModuleRoute>} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRole="doctor" />}>
          <Route element={<DoctorLayout />}>
            <Route
              path={panelHome.doctor}
              element={
                <Suspense fallback={<LoadingScreen variant="section" />}>
                  {doctorAgenda}
                </Suspense>
              }
            />
            <Route path={doctorPatientsPath} element={<PatientsPage />} />
            <Route
              path={doctorTreatmentFollowupPath}
              element={
                <Suspense fallback={<LoadingScreen variant="section" label="Abriendo seguimiento…" />}>
                  <TreatmentFollowupPage />
                </Suspense>
              }
            />
            <Route path="/patients/:patientId/odontograma" element={<PlanModuleRoute module="odontogram"><DentalChartPage backTo={doctorPatientsPath} /></PlanModuleRoute>} />
            <Route path="/prescription" element={<PlanModuleRoute module="prescriptions"><PrescriptionPage /></PlanModuleRoute>} />
            <Route path={`${doctorChartPath}/:patientId?`} element={<PlanModuleRoute module="odontogram"><DentalChartPage pickerPath={doctorChartPath} /></PlanModuleRoute>} />
            <Route path="/doctor-settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Ruta inicial */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Rutas inexistentes */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
        </Routes>
      </PlanAccessProvider>
    </AuthProvider>
  );
}
