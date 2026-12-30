
import { useEffect, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import MyAccountSection from "../components/MyAccountSection";
import OrganizationSection from "../components/OrganizationSection";
import SubscriptionSection from "../components/SubscriptionSection";


import "../css/SettingsPage.css";

import { useAuth } from "../../auth/hooks/useAuth";

type SettingsTab = "account" | "organization";

export default function SettingsPage({ subscriptionOnly = false }: { subscriptionOnly?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { hash } = useLocation();

  const { user, activeOrganization, setActiveOrganization } = useAuth();

  // Identificar si el usuario es propietario de alguna organización.
  const ownerOrganizations = user?.organizations.filter(
    (organization) => organization.role === "owner"
  );
  const stripeOutcome = searchParams.get("stripe");
  const stripeOrganization = ["success", "cancel", "portal", "renewal"].includes(stripeOutcome ?? "")
    ? ownerOrganizations?.find(({ id }) => String(id) === searchParams.get("billing_org"))
    : undefined;
  const stripeOrganizationId = stripeOrganization?.id;
  const organization = stripeOrganization ?? ownerOrganizations?.find(
    (organization) => organization.id === activeOrganization?.id
  ) ?? ownerOrganizations?.[0];

  const handledStripeReturn = useRef<string | null>(null);
  useEffect(() => {
    if (stripeOrganizationId === undefined) {
      handledStripeReturn.current = null;
      return;
    }
    const destination = `${stripeOrganizationId}:${stripeOutcome}`;
    if (handledStripeReturn.current !== destination) {
      if (activeOrganization?.id === stripeOrganizationId) {
        handledStripeReturn.current = destination;
      } else {
        setActiveOrganization(stripeOrganizationId);
      }
      return;
    }
    if (activeOrganization?.id !== undefined && activeOrganization.id !== stripeOrganizationId) {
      const params = new URLSearchParams(searchParams);
      params.delete("stripe");
      params.delete("billing_org");
      setSearchParams(params, { replace: true });
    }
  }, [activeOrganization?.id, searchParams, setActiveOrganization, setSearchParams, stripeOrganizationId, stripeOutcome]);
  const activeTab: SettingsTab = organization && searchParams.get("tab") === "organization" ? "organization" : "account";

  function setActiveTab(tab: SettingsTab) {
    const params = new URLSearchParams(searchParams);
    params.delete("stripe");
    params.delete("billing_org");
    if (tab === "organization") params.set("tab", tab);
    else params.delete("tab");
    setSearchParams(params, { replace: true });
  }

  useEffect(() => {
    if (!subscriptionOnly && activeTab === "organization" && hash === "#suscripcion") {
      document.getElementById("suscripcion")?.scrollIntoView({ block: "start" });
    }
  }, [activeTab, hash, subscriptionOnly]);

  if (subscriptionOnly) {
    return (
      <section className="settings-page settings-page--owner settings-page--subscription-only">
        <header className="settings-page__header">
          <div className="settings-page__heading">
            <h1 className="settings-page__title">Configuración</h1>
            {organization && <p className="settings-page__description">{organization.name}</p>}
          </div>
        </header>
        {organization && <SubscriptionSection organizationId={organization.id} />}
      </section>
    );
  }

  return (
    <main className={organization ? "settings-page settings-page--owner" : "settings-page"}>
      <header className="settings-page__header">
        <div className="settings-page__heading">
          <h1 className="settings-page__title">
            <span className="settings-page__title-primary">Configuración</span>{" "}
            {!organization && <span className="settings-page__title-accent">de cuenta</span>}
          </h1>
          <p className="settings-page__description">
            {organization ? "Administra tu cuenta y tu organización." : "Administra tu perfil y tu contraseña."}
          </p>
        </div>
      </header>

      <div
        className="settings-tabs"
        role="tablist"
        aria-label="Configuración"
        onKeyDown={(event) => {
          if (!organization || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === "Home" ? "account" : event.key === "End" ? "organization"
            : activeTab === "account" ? "organization" : "account";
          setActiveTab(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}
      >
        {/* MI CUENTA */}
        <button
          type="button"
          role="tab"
          id="tab-account"
          aria-selected={activeTab === "account"}
          aria-controls="panel-account"
          tabIndex={activeTab === "account" ? 0 : -1}
          className={`settings-tabs__item ${
            activeTab === "account" ? "is-active" : ""
          }`}
          onClick={() => setActiveTab("account")}
        >
          <span className="settings-tabs__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
          </span>

          <span>
            <strong>Mi cuenta</strong>
            <small>Perfil y seguridad</small>
          </span>
        </button>

        {/* PESTAÑAS EXCLUSIVAS DEL OWNER */}
        {organization && (
          <>
            {/* ORGANIZACIÓN */}
            <button
              type="button"
              role="tab"
              id="tab-organization"
              aria-selected={activeTab === "organization"}
              aria-controls="panel-organization"
              tabIndex={activeTab === "organization" ? 0 : -1}
              className={`settings-tabs__item ${
                activeTab === "organization" ? "is-active" : ""
              }`}
              onClick={() => setActiveTab("organization")}
            >
              <span className="settings-tabs__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M3 21h18M5 21V7l7-4 7 4v14" />
                  <path d="M9 21v-6h6v6M9 9h.01M15 9h.01" />
                </svg>
              </span>

              <span>
                <strong>Organización</strong>
                <small>Datos y suscripción</small>
              </span>
            </button>
          </>
        )}
      </div>

      <section className="settings-page__content">
        {/* MI CUENTA */}
        <div
          role="tabpanel"
          id="panel-account"
          aria-labelledby="tab-account"
          hidden={activeTab !== "account"}
        >
          <MyAccountSection isVisible={activeTab === "account"} />
        </div>

        {/* ORGANIZACIÓN */}
        {organization && (
          <div
            role="tabpanel"
            id="panel-organization"
            aria-labelledby="tab-organization"
            hidden={activeTab !== "organization"}
          >
            <OrganizationSection
              key={organization.id}
              organizationId={organization.id}
              organizationName={organization.name}
              isVisible={activeTab === "organization"}
            />
          </div>
        )}
      </section>
    </main>
  );
}
