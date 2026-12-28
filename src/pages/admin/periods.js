/** The periods the dashboard counts over; `before` names the same stretch of the one before it. */
export const PERIODS = [
  { id: 'month', label: 'This month', before: 'by this day last month', months: 1 },
  { id: 'quarter', label: 'This quarter', before: 'by this point last quarter', months: 3 },
  { id: 'year', label: 'This year', before: 'by this day last year', months: 12 },
  { id: 'all', label: 'All time' },
];
export const periodOf = (id) => PERIODS.find((p) => p.id === id) || PERIODS.at(-1);

/** Mirrors period.ts on the backend: whoever hasn't picked a time zone has this one. */
export const DEFAULT_TIME_ZONE = 'Europe/Belgrade';

/** The days a period covers so far, on the calendar of `timeZone`: "1 Oct – 27 Dec 2026". */
export const periodDates = (id, timeZone, now = new Date()) => {
  const { months } = periodOf(id);
  const today = now.toLocaleDateString('en-GB', { timeZone, day: 'numeric', month: 'short', year: 'numeric' });
  if (!months) return `Everything until ${today}`;
  const month = Number(now.toLocaleDateString('en-US', { timeZone, month: 'numeric' })) - 1;
  const first = month - (month % months);
  if (first < month) return `1 ${new Date(2000, first, 1).toLocaleDateString('en-GB', { month: 'short' })} – ${today}`;
  return today.startsWith('1 ') ? today : `1 – ${today}`;
};
