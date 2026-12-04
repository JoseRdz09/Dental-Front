export type NotificationRow = {
  appointment_id: number;
  status: string;
  start_at: string;
  minutes_until: number;
  is_urgent: boolean;
  patient: { id: number; name: string | null; phone: string | null; has_whatsapp: boolean };
  dentist: { id: number; name: string } | null;
  confirmation_contacts: number;
  reminder_contacts: number;
  last_contacted_at: string | null;
};

export type Meta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  timezone: string;
};

export type Summary = {
  confirmations: number;
  reminders_tomorrow: number;
  reminders_upcoming: number;
  unconfirmed: number;
};

export type TabKey = 'confirmations' | 'reminders' | 'unconfirmed';
export type ReminderWindow = 'tomorrow' | 'upcoming';

export type Filters = {
  reminderWindow: ReminderWindow;
  onlyUnsent: boolean;
  withinHours: string;
};

export type NotificationListResponse = {
  data: NotificationRow[];
  meta: Meta;
};
