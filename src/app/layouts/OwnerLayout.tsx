import { Outlet } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import PanelSubscriptionContent from "../features/plan-access/components/PanelSubscriptionContent";
import { useAuth } from "../features/auth/hooks/useAuth";
import "./css/AdminLayout.css";
import "./css/OwnerLayout.css";

export default function OwnerLayout() {
  const { activeOrganization, organizations, setActiveOrganization } = useAuth();
  const ownerOrganizations = organizations.filter(({ role }) => role === "owner");

  return (
    <div className="sidebar-layout sidebar-layout--owner">
      <Sidebar
        role="owner"
        name={activeOrganization?.name}
      />

      <main className="sidebar-content">
        {ownerOrganizations.length > 1 && (
          <label className="panel-context-picker">
            Organización activa
            <select value={activeOrganization?.id} onChange={(event) => setActiveOrganization(Number(event.target.value))}>
              {ownerOrganizations.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        <PanelSubscriptionContent><Outlet /></PanelSubscriptionContent>
      </main>
    </div>
  );
}
