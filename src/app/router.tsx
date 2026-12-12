import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute.tsx";
import { AuthProvider } from "../app/features/auth/AuthContext.tsx";

import LoginPage from "../app/features/auth/pages/LoginPage.tsx";
import DashboardPage from "../app/features/admin/dashboard/DashboardPage.tsx";
import OwnerDashboard from "./features/owner/dashboard-owner/pages/Dashboard-Owner.tsx";
import AdminLayout from "../app/layouts/AdminLayout.tsx";
import OwnerLayout from "./layouts/OwnerLayout.tsx";
import PatientsPage from "../app/features/admin/patients/page/PatientsPage.tsx";
import SettingsPage from "../app/features/settings/pages/SettingsPage.tsx";
import ClinicsPage from "./features/owner/clinics/pages/ClinicsPage.tsx";
import Clinicalteam from "./features/owner/clinical-team/pages/ClinicalteamPage.tsx";
import BillingPage from "./features/owner/Billing/pages/BillingPage.tsx";
import TreatmentsPage from "./features/owner/treatments/pages/TreatmentsPage.tsx";
import PaymentsPage from "./features/admin/payment/pages/PaymentsPage.tsx";
import FinancesPage from "./features/owner/finances/pages/FinancesPage.tsx";
import NotificatiosnPage from "./features/admin/notifications/pages/NotificationsPage.tsx";
import FolloUpPage from "./features/admin/follow-up/pages/FollowUpPage.tsx";
import InventoryPage from "./features/owner/inventory/pages/InventoryPage.tsx"
import WhatsAppTemplatesPage from "./features/owner/watsApp-templates/pages/WhatsAppTemplatesPage.tsx"
import PrescriptionPage from "./features/admin/prescription/pages/PrescriptionPage.tsx";



export default function AppRouter() {
  return (
    <AuthProvider>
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
            <Route path="/finances" element={<FinancesPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/treatments" element={<TreatmentsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/" element={< FolloUpPage />} />
            <Route path="/whatsapptamplates" element={<WhatsAppTemplatesPage />} />
            <Route path="/owner-settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Panel del administrador de clínica */}
        <Route element={<ProtectedRoute allowedRole="clinic_admin" />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/prescription" element={<PrescriptionPage />} />
            <Route path="/payments" element={<PaymentsPage/>} />
            <Route path="/FollowUp" element={< FolloUpPage />} />
            <Route path="/msjnotifications" element={< NotificatiosnPage />} />
            <Route path="/settings" element={<SettingsPage />} />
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
    </AuthProvider>
  );
}