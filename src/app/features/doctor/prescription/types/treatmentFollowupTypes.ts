export interface NextTreatmentDraft {
  treatment_id: number | null;
  planned_date: string | null;
  notes: string | null;
}

export interface NextTreatment extends Omit<NextTreatmentDraft, "treatment_id"> {
  treatment: string;
  doctor: string | null;
}

export interface CompletedTreatmentVisit {
  id: number;
  date: string;
  doctor: string | null;
  treatments: string[];
}

export interface TreatmentFollowup {
  can_edit: boolean;
  timezone: string;
  available_treatments: { id: number; name: string }[];
  next_treatment: NextTreatment | null;
  completed: CompletedTreatmentVisit[];
  has_more: boolean;
}
