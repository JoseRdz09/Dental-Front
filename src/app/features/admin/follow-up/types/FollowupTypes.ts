export interface PendingParams {
  clinic_id?: number;
  page?: number;
  limit?: number;
  search?: string;
  contact_period?: ContactPeriod;
  followup_status?: FollowupStatus;
}

export interface PendingPatient {
  clinic_id: number;
  patient_id: number;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;

  last_attended_at: string;
  days_since_last_visit: number;
  last_treatment: string | null;
  followup_status: FollowupStatus;

  last_contact_at: string | null;
  last_outcome: FollowupOutcome | null;
  scheduled_followup_at: string | null;
  do_not_contact?: boolean;
}

export interface PendingResponse {
  items: PendingPatient[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Registro individual de la bitácora.
 */
export interface FollowupRecord {
  id: number;
  clinic_id: number;
  patient_id: number;
  user_id: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

/**
 * Información del paciente y su historial de notas.
 */
export interface FollowupHistory {
  patient: {
    id: number;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    do_not_contact: boolean;
  };

  last_attended_at: string | null;

  contacts: FollowupContact[];
}

/**
 * Datos para registrar una nota.
 */
export type FollowupChannel = 'whatsapp' | 'call';

export type FollowupOutcome =
  | 'contacted'
  | 'no_answer'
  | 'scheduled'
  | 'declined'
  | 'wrong_number';

// export type FollowupStatus = 'never' | 'recent' | 'overdue';

export type FollowupStatus =
  | 'new'
  | 'recent'
  | 'pending'
  | 'overdue';

export interface CreateFollowupPayload {
  patient_id: number;
  channel: FollowupChannel;
  outcome: FollowupOutcome;
  notes?: string | null;
  next_followup_at?: string;
  remind_in_days?: number;
  do_not_contact?: boolean;
}

export interface ContactedParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface ContactedPatient {
  id: number;
  patient_id: number;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  channel: FollowupChannel;
  outcome: FollowupOutcome;
  contacted_at: string;
  next_followup_at: string | null;
  notes: string | null;
  contacted_by: number | null;
}

export interface ContactedResponse {
  data: ContactedPatient[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface FollowupContact {
  id: number;
  channel: FollowupChannel;
  outcome: FollowupOutcome;
  contacted_at: string;
  next_followup_at: string | null;
  notes: string | null;
  contacted_by: number | null;
}

export type ContactPeriod =
  | 'today'
  | 'last_7_days'
  | 'last_30_days'
  | 'older_30_days'
  | 'never';

//WhatsApp
export interface WhatsAppTemplate {
  id: number;
  name: string;
  category: string;
  body: string;
}

export interface WhatsAppTemplatesResult {
  templates: WhatsAppTemplate[];
  clinicName: string;
}
export interface WhatsAppLinkPayload {
  patient_id: number;
  clinic_id: number;
  template_id?: number;
  category?: string;
  appointment_id?: number;
}

export interface WhatsAppLinkResult {
  url: string;
  message: string | null;
}