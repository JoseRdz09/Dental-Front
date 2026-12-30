
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Activity,
  LayoutGrid,
  CalendarDays,
  RotateCcwClock,
  Users,
  Pill,
  Headset,
  Settings,
  PackagePlus,
  UserRoundSearch,
  LogOut,
  LockKeyhole,
  Menu,
  ChevronLeft,
  HandCoins,
  Building2,
  CreditCard,
  Banknote,
  MessagesCircle,
  MessageCircle,
  NotepadText,
} from "lucide-react";

import { SupportAlerts } from "../app/features/owner/support/components/SupportAlerts";
import FinanceUpgradeDialog from "../app/features/alertplans/components/FinanceUpgradeDialog";
import InventoryUpgradeDialog from "../app/features/alertplans/components/InventoryUpgradeDialog";
import PlanUpgradeDialog from "../app/features/alertplans/components/PlanUpgradeDialog";
import { useAuth } from "../app/features/auth/hooks/useAuth";
import { usePlanAccess } from "../app/features/plan-access/hooks/usePlanAccess";
import type { PlanModule, PlanUpgrade } from "../app/features/plan-access/types/planAccess";
import { doctorChartPath, doctorPatientsPath, doctorTreatmentFollowupPath, ownerSettingsPath, ownerSupportPath, ownerSubscriptionPath } from "../app/features/auth/panelAccess";
import type { PanelRole } from "../types/auth";

interface SidebarProps {
  role: PanelRole;
  name?: string;
  logo?: string | null;
}

interface MenuItem {
  label: string;
  path: string;
  icon: React.ElementType;
  module?: PlanModule;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const ownerMenuGroups: MenuGroup[] = [
  {
    title: "ORGANIZACIÓN",
    items: [
      { label: "Dashboard", path: "/owner-dashboard", icon: LayoutGrid },
      { label: "Clínicas", path: "/clinics", icon: Building2 },
      { label: "Equipo clínico", path: "/team", icon: Users },
    ],
  },
  {
    title: "GESTIÓN",
    items: [
      { label: "Tratamientos", path: "/treatments", icon: Pill },
      { label: "Inventario", path: "/inventory", icon: PackagePlus, module: "inventory" },
    ],
  },
  {
    title: "FINANZAS",
    items: [
      { label: "Gastos y finanzas", path: "/finances", icon: HandCoins, module: "finance" },
      { label: "Corte de caja", path: "/owner-cashier", icon: Banknote },
      { label: "Facturación", path: "/billing", icon: CreditCard },
    ],
  },
  {
    title: "COMUNICACIÓN",
    items: [
      {
        label: "Plantillas de WhatsApp",
        path: "/whatsapptamplates",
        icon: MessagesCircle,
        module: "whatsapp",
      },
    ],
  },
  {
    title: "SISTEMA",
    items: [
      { label: "Configuración", path: ownerSettingsPath, icon: Settings },
    ],
  },
];

const adminMenuGroups: MenuGroup[] = [
  {
    title: "GESTIÓN CLÍNICA",
    items: [
      { label: "Calendario", path: "/dashboard", icon: CalendarDays },
      { label: "Pacientes", path: "/patients", icon: Users },
    ],
  },
  {
    title: "ADMINISTRACIÓN",
    items: [
      { label: "Cobros y adeudos", path: "/payments", icon: Banknote },
      { label: "Corte de caja", path: "/cashier", icon: Banknote },
    ],
  },
  {
    title: "COMUNICACIÓN",
    items: [
      { label: "Seguimiento", path: "/FollowUp", icon: UserRoundSearch, module: "followups" },
      {
        label: "Mensajes y notificaciones",
        path: "/msjnotifications",
        icon: MessageCircle,
        module: "notifications",
      },
    ],
  },
  {
    title: "SISTEMA",
    items: [
      { label: "Configuración", path: "/settings", icon: Settings },
    ],
  },
];

const menuByRole = {
  owner: ownerMenuGroups,
  clinic_admin: adminMenuGroups,
  doctor: [
    {
      title: "ATENCIÓN CLÍNICA",
      items: [
        { label: "Mis citas", path: "/doctor/appointments", icon: CalendarDays },
        { label: "Pacientes", path: doctorPatientsPath, icon: Users },
        { label: "Seguimiento", path: doctorTreatmentFollowupPath, icon: RotateCcwClock },
        { label: "Odontograma", path: doctorChartPath, icon: Users, module: "odontogram" },
        { label: "Recetas", path: "/prescription", icon: NotepadText, module: "prescriptions" },
      ],
    },
    {
      title: "SISTEMA",
      items: [
        { label: "Mi cuenta", path: "/doctor-settings", icon: Settings },
      ],
    },
  ],
} satisfies Record<PanelRole, MenuGroup[]>;

const subtitleByRole: Record<PanelRole, string> = {
  owner: "Panel de organización",
  clinic_admin: "Panel de clínica",
  doctor: "Panel del doctor",
};

const MOBILE_BREAKPOINT = 768;
const upgradeDialogs: Partial<Record<PlanModule, React.ComponentType<{ upgrade?: PlanUpgrade; onClose: () => void }>>> = {
  finance: FinanceUpgradeDialog,
  inventory: InventoryUpgradeDialog,
};

export default function Sidebar({
  role,
  name,
  logo,
}: SidebarProps) {
  const { signOut } = useAuth();
  const { data, isError: planAccessError } = usePlanAccess();
  const planAccess = planAccessError ? undefined : data;
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [selectedModule, setSelectedModule] = useState<{ module: PlanModule; label: string } | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      `(max-width: ${MOBILE_BREAKPOINT}px)`
    );

    const handleScreenChange = (
      event: MediaQueryList | MediaQueryListEvent
    ) => {
      setCollapsed(event.matches);
    };

    handleScreenChange(mediaQuery);

    mediaQuery.addEventListener("change", handleScreenChange);

    return () => {
      mediaQuery.removeEventListener("change", handleScreenChange);
    };
  }, []);

  const isOwner = role === "owner";
  const suspended = data !== undefined && (!data.subscription_active || !data.plan);

  const menuGroups: MenuGroup[] = menuByRole[role];
  const visibleGroups = menuGroups.map(({ title, items }) => ({
    title,
    items: items.filter(({ module }) => isOwner || !module || planAccess?.modules[module]),
  })).filter(({ items }) => items.length > 0);

  const displayName =
    name || (isOwner ? "Mi organización" : "Mi clínica");

  const subtitle = subtitleByRole[role];
  const closeUpgradeDialog = () => setSelectedModule(null);
  const UpgradeDialog = selectedModule && upgradeDialogs[selectedModule.module];
  const upgrade = selectedModule ? planAccess?.upgrades?.[selectedModule.module] : undefined;
  const planName = planAccess?.plan?.name;

  const handleLogout = async () => {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>

      {/* Identidad de organización o clínica */}
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          {logo ? (
            <img
              src={logo}
              alt={`Logo de ${displayName}`}
              className="sidebar-logo-image"
            />
          ) : (
            <Activity size={24} />
          )}
        </div>

        <div className="sidebar-brand-text">
          <h2>{displayName}</h2>
          <span>{subtitle}</span>
        </div>
      </div>

      {/* Contraer menú */}
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setCollapsed((prev) => !prev)}
        aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
        title={collapsed ? "Expandir menú" : "Contraer menú"}
      >
        {collapsed ? (
          <Menu size={22} />
        ) : (
          <ChevronLeft size={22} />
        )}

        <span>{collapsed ? "" : "Contraer menú"}</span>
      </button>

      {/* Navegación */}
      <nav className="sidebar-nav">
        {visibleGroups.map((group) => (
          <div className="sidebar-group" key={group.title}>

            <p className="sidebar-section-title">
              {group.title}
            </p>

            {group.items.map(({ label, path, icon: Icon, module }) => {
              if (suspended && !(isOwner && (path === ownerSettingsPath || path === ownerSupportPath))) {
                return (
                  <button key={path} type="button" disabled className="sidebar-link sidebar-link--locked" title="Suscripción sin vigencia">
                    <Icon size={20} aria-hidden="true" />
                    <span>{label}</span>
                    <LockKeyhole className="sidebar-link-lock" size={14} aria-hidden="true" />
                  </button>
                );
              }

              if (module && !planAccess?.modules[module]) {
                const reason = planAccess
                  ? "Tu plan no incluye este módulo"
                  : planAccessError ? "No se pudo consultar el plan" : "Consultando acceso del plan";
                const description = `${label}. ${reason}`;

                return (
                  <button
                    key={path}
                    type="button"
                    disabled={!planAccess}
                    onClick={() => setSelectedModule({ module, label })}
                    className="sidebar-link sidebar-link--locked"
                    aria-haspopup={planAccess ? "dialog" : undefined}
                    aria-label={description}
                    title={description}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span>{label}</span>
                    <LockKeyhole className="sidebar-link-lock" size={14} aria-hidden="true" />
                  </button>
                );
              }

              return (
                <NavLink
                  key={path}
                  to={suspended && path === ownerSettingsPath ? ownerSubscriptionPath : path}
                  end={path !== doctorChartPath}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={20} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              );
            })}

          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        {isOwner && (
          <NavLink
            to={ownerSupportPath}
            aria-label="Soporte"
            title={collapsed ? "Soporte" : undefined}
            className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
          >
            <Headset size={20} aria-hidden="true" />
            <span>Soporte</span>
            <SupportAlerts />
          </NavLink>
        )}
        <button
          type="button"
          className="sidebar-link logout-button"
          onClick={handleLogout}
          title={collapsed ? "Cerrar sesión" : undefined}
        >
          <LogOut size={20} />
          <span>Cerrar sesión</span>
        </button>
      </div>

      {!suspended && (UpgradeDialog ? <UpgradeDialog upgrade={upgrade} onClose={closeUpgradeDialog} /> : selectedModule && (
        <PlanUpgradeDialog
          title={selectedModule.label}
          upgrade={upgrade}
          description={planName ? `El plan ${planName} no incluye este módulo.` : "El plan actual no incluye este módulo."}
          onClose={closeUpgradeDialog}
        />
      ))}
    </aside>
  );
}
