import { lazy, Suspense, type ReactNode } from "react";
import LoadingScreen from "../../../../assets/shared/components/LoadingScreen";
import { Link, useMatch } from "react-router-dom";
import { useAuth } from "../../auth/hooks/useAuth";
import { ownerSettingsPath, ownerSupportPath } from "../../auth/panelAccess";
import ModalsBlocked from "../../alertplans/components/ModalsBlocked";
import { usePlanAccess } from "../hooks/usePlanAccess";
import StripeRenewalNotice from "./StripeRenewalNotice";
import "../css/PanelSubscriptionContent.css";

const SettingsPage = lazy(() => import("../../settings/pages/SettingsPage"));

export default function PanelSubscriptionContent({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingScreen variant="section" />}>
      <SubscriptionAccess>{children}</SubscriptionAccess>
    </Suspense>
  );
}

function SubscriptionAccess({ children }: { children: ReactNode }) {
  const { role, activeClinic } = useAuth();
  const settingsRoute = useMatch({ path: ownerSettingsPath, end: true });
  const clinicsRoute = useMatch({ path: "/clinics", end: true });
  const access = usePlanAccess();
  const supportRoute = useMatch(ownerSupportPath);

  if (role === "owner" && supportRoute) return children;

  if (access.data && (!access.data.subscription_active || !access.data.plan)) {
    if (role === "owner" && clinicsRoute && access.data.clinic_selection?.options.length) {
      return children;
    }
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
          billingGraceExpired={access.data.renewal?.status === "expired"}
          canSelectClinic={Boolean(access.data.clinic_selection?.options.length)}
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

  const adminSuspendedIds = access.data.admin_suspended_clinic_ids ?? [];
  if (role === "owner" && !activeClinic && !clinicsRoute && !settingsRoute && adminSuspendedIds.length > 0
    && (access.data.clinic_ids === null || access.data.clinic_ids.some((id) => adminSuspendedIds.includes(id)))) {
    return (
      <section className="plan-module-state" role="status">
        <p>La clínica está suspendida por la administración de la plataforma.</p>
        <Link to="/clinics">Ver clínicas</Link>
      </section>
    );
  }
  if (role === "owner" && !clinicsRoute && access.data.clinic_ids?.length === 0
    && access.data.clinic_selection?.options.length) {
    return (
      <section className="plan-module-state" role="status">
        <p>Elige qué clínica seguirá operando con el plan de tu organización.</p>
        <Link to="/clinics">Elegir clínica</Link>
      </section>
    );
  }

  if (role !== "owner" && !activeClinic && (adminSuspendedIds.length > 0 || access.data.clinic_ids?.length === 0)) {
    return (
      <section className="plan-module-state" role="status">
        <p>{adminSuspendedIds.length > 0
          ? "Tu clínica fue suspendida por la administración de la plataforma."
          : "Tu clínica está suspendida por el límite del plan vigente."}</p>
        <button type="button" onClick={() => void access.refetch()} disabled={access.isFetching}>Verificar acceso</button>
      </section>
    );
  }

  if (role !== "owner" && activeClinic && (adminSuspendedIds.includes(activeClinic.id)
    || (access.data.clinic_ids && !access.data.clinic_ids.includes(activeClinic.id)))) {
    return <div className="plan-module-state" role="status">Actualizando acceso a clínicas…</div>;
  }

  return (
    <>
      {role === "owner" && !settingsRoute && access.data.renewal && (
        <StripeRenewalNotice renewal={access.data.renewal} showLink />
      )}
      {children}
    </>
  );
}
