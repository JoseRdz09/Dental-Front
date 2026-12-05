export type NotificationRow = {
  appointment_id: number;
  status: string;
  category: string;
  start_at: string;
  end_at: string;
  minutes_until: number;
  is_urgent: boolean;
  patient: { id: number; name: string | null; phone: string | null; has_whatsapp: boolean };
  dentist: { id: number; name: string } | null;
  contacts: number;
  last_contact_at: string | null;
};

export type Meta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  timezone: string;
};

export type Summary = Record<TabKey, number>;
export type TabKey = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type ReminderWindow = 'all' | 'tomorrow' | 'upcoming';


export interface Filters {
  reminderWindow: ReminderWindow;
  onlyUnsent: boolean;
}

export type NotificationListResponse = {
  data: NotificationRow[];
  meta: Meta;
};

