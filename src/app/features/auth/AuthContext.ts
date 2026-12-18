
import { createContext } from "react";
import type {
  LoginCredentials,
  LoginResponse,
  User,
  Organization,
  Clinic,
  UserRole,
} from "../../../types/auth";

export interface AuthContextType {
  user: User | null;
  loading: boolean;

  // Datos disponibles
  organizations: Organization[];
  clinics: Clinic[];

  // Contexto seleccionado
  activeOrganization: Organization | null;
  activeClinic: Clinic | null;

  // Rol y pertenencia
  role: UserRole | null;
  isOwner: boolean;
  isClinicAdmin: boolean;
  hasOrganization: boolean;
  hasClinic: boolean;

  // Selectores
  setActiveOrganization: (id: number) => void;
  setActiveClinic: (id: number) => void;

  // Autenticación
  signIn: (credentials: LoginCredentials) => Promise<LoginResponse>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
