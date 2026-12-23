import { createContext } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { PlanAccess } from "../types/planAccess";

export const PlanAccessContext = createContext<UseQueryResult<PlanAccess> | null>(null);
