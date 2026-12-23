import { useContext } from "react";
import { PlanAccessContext } from "../context/PlanAccessContext";

export function usePlanAccess() {
  const access = useContext(PlanAccessContext);
  if (access === null) throw new Error("usePlanAccess requiere PlanAccessProvider.");
  return access;
}
