export const MOBILE_CALENDAR_QUERY = "(max-width: 700px)";

const pad = (value: number) => String(value).padStart(2, "0");

export function formatLocalDateTime(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const abs = Math.abs(offset);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}` +
    `${offset >= 0 ? "+" : "-"}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

// Match FullCalendar's Spanish Monday-first week and exclusive end.
export function calendarRange(date: Date, mobile: boolean) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  if (!mobile) start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const end = new Date(start);
  end.setDate(end.getDate() + (mobile ? 1 : 7));
  return { start: formatLocalDateTime(start), end: formatLocalDateTime(end) };
}

export function initialCalendarRange() {
  return calendarRange(new Date(), window.matchMedia(MOBILE_CALENDAR_QUERY).matches);
}
