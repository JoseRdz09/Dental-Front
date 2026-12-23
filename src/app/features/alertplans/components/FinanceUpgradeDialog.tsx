import { HandCoins } from "lucide-react";
import type { PlanUpgrade } from "../../plan-access/types/planAccess";
import PlanUpgradeDialog from "./PlanUpgradeDialog";

const benefits = [
  "Registro de gastos por categoría",
  "Resumen mensual de ingresos y gastos",
  "Seguimiento de cuentas por pagar y por cobrar",
  "Consulta del saldo disponible y del margen mensual",
];

export default function FinanceUpgradeDialog({ upgrade, onClose }: { upgrade?: PlanUpgrade; onClose: () => void }) {
  return (
    <PlanUpgradeDialog
      icon={HandCoins}
      title="Desbloquea Gastos y finanzas"
      description="Consulta cuánto ingresa, cuánto gasta y cuánto tiene disponible tu clínica desde un solo lugar."
      benefits={benefits}
      upgrade={upgrade}
      onClose={onClose}
    />
  );
}
