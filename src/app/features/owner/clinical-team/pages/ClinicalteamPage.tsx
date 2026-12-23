import ClinicTeam from "../components/ClinicTeam";
import "../css/ClinicTeamPage.css"

export default function ClinicalteamPage() {
  return (
    <div className="clinic-team-page">
       <section >
      <header className="clinic-team__header">
              <div>
                <h1>
                  <span className="clinic-team__title-primary">Equipo</span>{" "}
                  <span className="clinic-team__title-accent">clínico</span>
                  
                </h1>
                <p className="clinic-team__description"> Gestiona el equipo clínico.</p>
              </div>
      </header>
    </section>
      <ClinicTeam />
    </div>
  );
}
