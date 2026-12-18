
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Activity,
  LayoutGrid,
  CalendarDays,
  Users,
  Pill,
  Settings,
  PackagePlus,
  UserRoundSearch,
  LogOut,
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

import { useAuth } from "../app/features/auth/hooks/useAuth";

type UserRole = "owner" | "admin";

interface SidebarProps {
  role: UserRole;
  name?: string;
  logo?: string | null;
}

interface MenuItem {
  label: string;
  path: string;
  icon: React.ElementType;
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
      { label: "Inventario", path: "/inventory", icon: PackagePlus },
    ],
  },
  {
    title: "FINANZAS",
    items: [
      { label: "Gastos y finanzas", path: "/finances", icon: HandCoins },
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
      },
    ],
  },
  {
    title: "SISTEMA",
    items: [
      { label: "Configuración", path: "/owner-settings", icon: Settings },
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
      { label: "Recetas", path: "/prescription", icon: NotepadText },
      { label: "Pagos y adeudos", path: "/payments", icon: Banknote },
    ],
  },
  {
    title: "COMUNICACIÓN",
    items: [
      { label: "Seguimiento", path: "/FollowUp", icon: UserRoundSearch },
      {
        label: "Mensajes y notificaciones",
        path: "/msjnotifications",
        icon: MessageCircle,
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

const MOBILE_BREAKPOINT = 768;

export default function Sidebar({
  role,
  name,
  logo,
}: SidebarProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);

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

  const menuGroups = isOwner
    ? ownerMenuGroups
    : adminMenuGroups;

  const displayName =
    name || (isOwner ? "Mi organización" : "Mi clínica");

  const subtitle = isOwner
    ? "Panel de organización"
    : "Panel de clínica";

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
        {menuGroups.map((group) => (
          <div className="sidebar-group" key={group.title}>

            <p className="sidebar-section-title">
              {group.title}
            </p>

            {group.items.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={20} />
                <span>{label}</span>
              </NavLink>
            ))}

          </div>
        ))}
      </nav>

      {/* Cerrar sesión */}
      <div className="sidebar-bottom">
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

    </aside>
  );
}
