import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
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
import PatientsPage from "../app/features/admin/patients/page/PatientsPage.tsx";
import SettingsPage from "../app/features/settings/pages/SettingsPage.tsx";
import ClinicsPage from "./features/owner/clinics/pages/ClinicsPage.tsx";
import Clinicalteam from "./features/owner/clinical-team/pages/ClinicalteamPage.tsx";
import BillingPage from "./features/owner/Billing/pages/BillingPage.tsx";
import TreatmentsPage from "./features/owner/treatments/pages/TreatmentsPage.tsx";
import PaymentsPage from "./features/admin/payment/pages/PaymentsPage.tsx";
import CashierPage from "./features/admin/cashier/pages/CashierPage";
import FinancesPage from "./features/owner/finances/pages/FinancesPage.tsx";
import NotificatiosnPage from "./features/admin/notifications/pages/NotificationsPage.tsx";
import FolloUpPage from "./features/admin/follow-up/pages/FollowUpPage.tsx";
import InventoryPage from "./features/owner/inventory/pages/InventoryPage.tsx"
import WhatsAppTemplatesPage from "./features/owner/watsApp-templates/pages/WhatsAppTemplatesPage.tsx"
import PrescriptionPage from "./features/doctor/prescription/pages/PrescriptionPage.tsx";
import DentalChartPage from "./features/doctor/dental-chart/pages/DentalChartPage.tsx";

const DashboardPage = lazy(() => import("./features/admin/dashboard/DashboardPage.tsx"));
const DoctorAppointmentsPage = lazy(() => import("./features/doctor/appointments/pages/DoctorAppointmentsPage.tsx"));
const TreatmentFollowupPage = lazy(() => import("./features/doctor/prescription/pages/TreatmentFollowupPage.tsx"));

export default function AppRouter() {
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
                  <DashboardPage />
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
                  <DoctorAppointmentsPage />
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
