import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../app/features/auth/hooks/useAuth";
import { panelHome } from "../app/features/auth/panelAccess";
import type { PanelRole } from "../types/auth";

interface ProtectedRouteProps {
  allowedRole: PanelRole;
}

export default function ProtectedRoute({
  allowedRole,
}: ProtectedRouteProps) {
  const { role, loading } = useAuth();

  if (loading) {
    return <div className="auth-loading">Verificando sesión...</div>;
  }

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  if (role !== allowedRole) {
    return <Navigate to={panelHome[role]} replace />;
  }

  return <Outlet />;
}
