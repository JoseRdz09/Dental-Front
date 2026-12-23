import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../../auth/hooks/useAuth";
import { panelHome } from "../../auth/panelAccess";
import { usePlanAccess } from "../hooks/usePlanAccess";
import type { PlanModule } from "../types/planAccess";

export default function PlanModuleRoute({ module, children }: { module: PlanModule; children: ReactNode }) {
  const { role, activeOrganization, activeClinic } = useAuth();
  const access = usePlanAccess();

  if (!role) return null;

  const home = panelHome[role];
  const organizationId = role === "owner" ? activeOrganization?.id : activeClinic?.organization_id;

  if (!organizationId) return <Navigate to={home} replace />;

  if (access.isError || access.isPending) {
    return (
      <section className="plan-module-state" role={access.isError ? "alert" : "status"}>
        {access.isError ? (
          <>
            <p>No se pudo consultar el acceso del plan.</p>
            <button type="button" onClick={() => void access.refetch()} disabled={access.isFetching}>Reintentar</button>
          </>
        ) : <p>Consultando acceso del plan…</p>}
      </section>
    );
  }

  if (!access.data.modules[module]) {
    const planName = access.data.plan?.name;
    return (
      <section className="plan-module-state">
        <h1>Módulo no disponible</h1>
        <p>{planName ? `El plan ${planName} no incluye este módulo.` : "El plan de la organización no incluye este módulo."}</p>
        <Link to={home}>Volver al panel</Link>
      </section>
    );
  }

  return children;
}
