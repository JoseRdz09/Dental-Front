import type { FollowupChannel, FollowupOutcome } from '../types/FollowupTypes';

export const PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 300;

export const MIN_DAYS_OPTIONS = [
  { value: 0, label: 'Todos' },
  { value: 30, label: '1 mes o más' },
  { value: 90, label: '3 meses o más' },
  { value: 180, label: '6 meses o más' },
  { value: 365, label: '1 año o más' },
];

export const REMIND_DAYS_OPTIONS = [15, 30, 60, 90];

export const CHANNELS: { value: FollowupChannel; label: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'call', label: 'Llamada' },
];

export const OUTCOMES: { value: FollowupOutcome; label: string }[] = [
  { value: 'contacted', label: 'Hablé con el paciente' },
  { value: 'scheduled', label: 'Agendó cita' },
  { value: 'no_answer', label: 'No contestó' },
  { value: 'declined', label: 'No desea agendar' },
  { value: 'wrong_number', label: 'Número equivocado' },
];
