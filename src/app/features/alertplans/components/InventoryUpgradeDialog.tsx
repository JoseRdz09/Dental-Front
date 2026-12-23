import { PackagePlus } from "lucide-react";
import type { PlanUpgrade } from "../../plan-access/types/planAccess";
import PlanUpgradeDialog from "./PlanUpgradeDialog";

const benefits = [
  "Control de existencias",
  "Gestión de productos y proveedores",
  "Registro de compras",
  "Movimientos de inventario",
];

export default function InventoryUpgradeDialog({ upgrade, onClose }: { upgrade?: PlanUpgrade; onClose: () => void }) {
  return (
    <PlanUpgradeDialog
      icon={PackagePlus}
      title="Desbloquea la gestión de inventario"
      description="Administra los materiales, productos y recursos de tu clínica desde un solo lugar."
      benefits={benefits}
      upgrade={upgrade}
      onClose={onClose}
    />
  );
}
