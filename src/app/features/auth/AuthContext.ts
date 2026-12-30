
import { createContext } from "react";
import type {
  LoginCredentials,
  LoginResponse,
  User,
  Organization,
  Clinic,
  PanelRole,
} from "../../../types/auth";

export interface AuthContextType {
  user: User | null;
  loading: boolean;

  // Datos disponibles
  organizations: Organization[];
  clinics: Clinic[];
  availableClinics: Clinic[];

  // Contexto seleccionado
  activeOrganization: Organization | null;
  activeClinic: Clinic | null;
  planOrganizationId: number | undefined;

  // Rol y pertenencia
  role: PanelRole | null;
  isOwner: boolean;
  isClinicAdmin: boolean;
  hasOrganization: boolean;
  hasClinic: boolean;

  // Selectores
  setActiveOrganization: (id: number) => void;
  updateOrganizationName: (id: number, name: string) => void;
  setActiveClinic: (id: number) => void;
  setClinicPlanAccess: (organizationId: number, allowedClinicIds: number[] | null, adminSuspendedIds: number[]) => void;

  // Autenticación
  signIn: (credentials: LoginCredentials) => Promise<LoginResponse>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
