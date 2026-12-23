import { Link } from "react-router-dom";
import DashboardHeader from "../components/DashboardHeader";
import DashboardFilters from "../components/DashboardFilters";
import DashboardStats from "../components/DashboardStats";
import DashboardSalesCard from "../components/DashboardSalesCard";
import DashboardPerformance from "../components/DashboardPerformance";
import DashboardTeamCard from "../components/DashboardTeamCard";

import { useDashboard } from "../hooks/useDashboard";

import "../css/DashboardPage.css";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

const DashboardPage = () => {
  const {
    clinics,
    organizationName,
    clinicId,
    setClinicId,
    date,
    setDate,
    stats,
    team,
    loading,
    error,
  } = useDashboard();
  const hasClinics = clinics.length > 0;

  return (
    <main className="dashboard-page">
      <DashboardHeader
        organizationName={organizationName ?? "Panel del propietario"}
      />

      <div className="dashboard-page__body">
        {hasClinics && (
          <DashboardFilters
            clinics={clinics}
            clinicId={clinicId}
            date={date}
            onClinicChange={setClinicId}
            onDateChange={setDate}
          />
        )}

        {error && <p className="dashboard-page__error">{error}</p>}

        {loading && (!hasClinics || !stats) && (
          <LoadingScreen variant="section" />
        )}

        {!loading && !error && !hasClinics && (
          <section
            className="dashboard-page__empty"
            aria-labelledby="dashboard-empty-title"
          >
            <h2 id="dashboard-empty-title">
              Aún no tienes clínicas en esta organización
            </h2>
            <p>Agrega tu primera clínica para ver las estadísticas del dashboard.</p>
            <Link className="dashboard-page__empty-link" to="/clinics">
              Ir a Clínicas
            </Link>
          </section>
        )}

        {hasClinics && stats && (
          <>
            <DashboardStats stats={stats} date={date} />

            <section className="dashboard-page__bottom">
              <DashboardPerformance stats={stats} />

              <div className="dashboard-page__sidebar">
                <DashboardSalesCard sales={stats.todaySales} />

                <DashboardTeamCard
                  clinicId={clinicId}
                  clinics={clinics}
                  team={team} // pendiente: ver nota abajo
                />
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
};

export default DashboardPage;
