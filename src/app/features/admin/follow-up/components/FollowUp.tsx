
import { useState } from 'react';

import PendingFollowUps from './PendingFollowUps';
import ContactModal from './ContactModal';

import type {
  ContactPeriod,
  PendingPatient,
} from '../types/FollowupTypes';

import '../css/FollowUp.css';

export default function FollowUp() {
  const [contactPeriod, setContactPeriod] =
    useState<ContactPeriod | undefined>('never');

  const [selected, setSelected] = useState<PendingPatient | null>(null);

  const openFollowUp = (patient: PendingPatient) => {
    setSelected(patient);
  };

  const closeFollowUp = () => {
    setSelected(null);
  };

  

  return (
    <section className="sg">
      {/* <header className="sg-head">
        <div className="sg-heading">
          <span className="sg-eyebrow">GESTIÓN DE PACIENTES</span>

          <h1>Seguimiento de pacientes</h1>

          <p>
            Gestiona los pacientes pendientes de contactar y organiza
            sus seguimientos para mantener actualizada su atención.
          </p>
        </div>
      </header> */}

      <div className="sg-content">
        <PendingFollowUps
          contactPeriod={contactPeriod}
          onContactPeriodChange={setContactPeriod}
          onFollowUp={openFollowUp}
        />
      </div>

      {selected && (
        <ContactModal
          patient={selected}
          onClose={closeFollowUp}
          onSaved={closeFollowUp}
        />
      )}
    </section>
  );
}
