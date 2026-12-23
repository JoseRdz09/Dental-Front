
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import * as authService from "./services/authServices";
import { api } from "../../../lib/axios";
import { disconnectReverb } from "../../../lib/realtime/reverb";
import { planAccessKey } from "../plan-access/queries/planAccessQuery";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import type {
  LoginCredentials,
  LoginResponse,
  User,
  Organization,
  Clinic,
} from "../../../types/auth";

import { AuthContext } from "./AuthContext";
import { getPanelRole } from "./panelAccess";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeOrganization, setActiveOrganizationState] =
    useState<Organization | null>(null);

  const [activeClinic, setActiveClinicState] =
    useState<Clinic | null>(null);

  // Datos disponibles
  const organizations = user?.organizations ?? [];
  const clinics = user?.clinics ?? [];

  // Identificar roles
  const isOwner = organizations.some(
    (organization) => organization.role === "owner"
  );

  const isClinicAdmin = clinics.some(
    (clinic) => clinic.role === "clinic_admin"
  );

  const hasOrganization = organizations.length > 0;
  const hasClinic = clinics.length > 0;

  // Obtener clínicas correspondientes a la organización activa
  const availableClinics = isOwner && activeOrganization
    ? clinics.filter(
        (clinic) =>
          clinic.organization_id === activeOrganization.id
      )
    : clinics;

  const role = getPanelRole(organizations, clinics);

  // Inicializar contexto después de autenticarse
  const initializeUser = useCallback((authenticatedUser: User) => {
    setUser(authenticatedUser);

    const ownerOrganization =
      authenticatedUser.organizations.find(
        (organization) => organization.role === "owner"
      ) ?? null;

    setActiveOrganizationState(ownerOrganization);

    if (ownerOrganization) {
      const firstClinic =
        authenticatedUser.clinics.find(
          (clinic) =>
            clinic.organization_id === ownerOrganization.id
        ) ?? null;

      setActiveClinicState(firstClinic);
    } else {
      const panelRole = getPanelRole(authenticatedUser.organizations, authenticatedUser.clinics);
      setActiveClinicState(
        authenticatedUser.clinics.find((clinic) => clinic.role === panelRole) ?? null
      );
    }
  }, []);

  const clearSession = useCallback(() => {
    disconnectReverb();
    setUser(null);
    setActiveOrganizationState(null);
    setActiveClinicState(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    if (!user) return;
    let expired = false;
    const interceptor = api.interceptors.response.use(undefined, (error) => {
      if (!expired && [401, 419].includes(error.response?.status)) {
        expired = true;
        clearSession();
        toast.error("La sesión terminó o se abrió en otra ventana. Inicia sesión de nuevo.");
      }
      if (!expired && error.response?.status === 403 && error.response.data?.code === "SUBSCRIPTION_INACTIVE") {
        void queryClient.invalidateQueries({ queryKey: planAccessKey }, { cancelRefetch: false });
      }
      return Promise.reject(error);
    });

    // La apertura inicial ya valida la sesión en /session/window.
    // Agrupar avisos simultáneos sin perder un cambio durante la petición.
    let disposed = false;
    let checking = false;
    let pending = false;
    const check = async () => {
      if (disposed || expired) return;
      if (checking) {
        pending = true;
        return;
      }
      checking = true;
      try {
        await api.get("/api/session/status", { timeout: 10000 });
      } catch {
        // El interceptor gestiona 401/419. Un fallo de red no cierra la sesión.
      } finally {
        checking = false;
        if (pending) {
          pending = false;
          void check();
        }
      }
    };
    const channel = new BroadcastChannel("dental-session");
    channel.onmessage = ({ data }) => {
      if (data === "session-changed") void check();
    };
    queueMicrotask(() => {
      if (!disposed) channel.postMessage("session-changed");
    });
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) void check();
    };
    window.addEventListener("pageshow", onRestore);
    return () => {
      disposed = true;
      api.interceptors.response.eject(interceptor);
      channel.close();
      window.removeEventListener("pageshow", onRestore);
    };
  }, [user, clearSession, queryClient]);

  // Recuperar sesión
  useEffect(() => {
    let active = true;

    authService
      .getCurrentUser()
      .then(({ user, organizations, clinics }) => {
        if (active) {
          initializeUser({
            ...user,
            organizations,
            clinics,
          });
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setActiveOrganizationState(null);
          setActiveClinicState(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initializeUser]);

  // Iniciar sesión
  const signIn = useCallback(
    async (
      credentials: LoginCredentials
    ): Promise<LoginResponse> => {
      const response = await authService.login(credentials);

      initializeUser({
        ...response.user,
        organizations: response.organizations,
        clinics: response.clinics,
      });

      return response;
    },
    [initializeUser]
  );

  // Cambiar organización activa
  const setActiveOrganization = useCallback(
    (id: number) => {
      const organization = organizations.find(
        (item) => item.id === id
      );

      if (!organization || organization.role !== "owner") return;

      setActiveOrganizationState(organization);

      // Seleccionar la primera clínica de esa organización
      const firstClinic =
        clinics.find(
          (clinic) => clinic.organization_id === organization.id
        ) ?? null;

      setActiveClinicState(firstClinic);
    },
    [organizations, clinics]
  );

  // Cambiar clínica activa
  const setActiveClinic = useCallback(
    (id: number) => {
      const clinic = availableClinics.find(
        (item) => item.id === id && (role === "owner" || item.role === role)
      );

      if (!clinic) return;

      setActiveClinicState(clinic);
    },
    [availableClinics, role]
  );

  // Cerrar sesión
  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,

        organizations,
        clinics,
        availableClinics,

        activeOrganization,
        activeClinic,

        role,
        isOwner,
        isClinicAdmin,
        hasOrganization,
        hasClinic,

        setActiveOrganization,
        setActiveClinic,

        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
