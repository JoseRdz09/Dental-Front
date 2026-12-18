
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import * as authService from "./services/authServices";

import type {
  LoginCredentials,
  LoginResponse,
  User,
  Organization,
  Clinic,
  UserRole,
} from "../../../types/auth";

import { AuthContext } from "./AuthContext";

export function AuthProvider({ children }: { children: ReactNode }) {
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

  // Rol efectivo
  const role: UserRole | null = isOwner
    ? "owner"
    : activeClinic?.role ?? null;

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
      // Clinic admin y demás roles de clínica
      setActiveClinicState(
        authenticatedUser.clinics[0] ?? null
      );
    }
  }, []);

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
        (item) => item.id === id
      );

      if (!clinic) return;

      setActiveClinicState(clinic);
    },
    [availableClinics]
  );

  // Cerrar sesión
  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setActiveOrganizationState(null);
      setActiveClinicState(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,

        organizations,
        clinics,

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
