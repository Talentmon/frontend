/** The periods the dashboard counts over; `before` names the same stretch of the one before it. */
export const PERIODS = [
  { id: 'month', label: 'This month', before: 'by this day last month' },
  { id: 'quarter', label: 'This quarter', before: 'by this point last quarter' },
  { id: 'year', label: 'This year', before: 'by this day last year' },
  { id: 'all', label: 'All time' },
];
export const periodOf = (id) => PERIODS.find((p) => p.id === id) || PERIODS.at(-1);
