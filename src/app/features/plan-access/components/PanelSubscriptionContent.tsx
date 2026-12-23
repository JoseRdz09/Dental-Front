import type { ReactNode } from "react";
import { useMatch } from "react-router-dom";
import { useAuth } from "../../auth/hooks/useAuth";
import { ownerSettingsPath } from "../../auth/panelAccess";
import ModalsBlocked from "../../alertplans/components/ModalsBlocked";
import SettingsPage from "../../settings/pages/SettingsPage";
import { usePlanAccess } from "../hooks/usePlanAccess";
import "../css/PanelSubscriptionContent.css";

export default function PanelSubscriptionContent({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const settingsRoute = useMatch({ path: ownerSettingsPath, end: true });
  const access = usePlanAccess();

  if (access.data?.subscription_active === false) {
    if (role === "owner" && settingsRoute) {
      return <SettingsPage subscriptionOnly />;
    }

    return (
      <>
        <div className="subscription-suspended-panel" aria-hidden="true">
          <div className="subscription-suspended-panel__heading" />
          <div className="subscription-suspended-panel__metrics"><div /><div /><div /></div>
          <div className="subscription-suspended-panel__body" />
        </div>
        <ModalsBlocked
          checking={access.isFetching}
          checkFailed={access.isError}
          onCheck={() => void access.refetch()}
        />
      </>
    );
  }

  if (access.isError) {
    return (
      <section className="plan-module-state" role="alert">
        <p>No se pudo verificar la suscripción.</p>
        <button type="button" onClick={() => void access.refetch()} disabled={access.isFetching}>Reintentar</button>
      </section>
    );
  }

  if (!access.data?.subscription_active) {
    return <div className="plan-module-state" role="status">Verificando suscripción…</div>;
  }

  return children;
}
