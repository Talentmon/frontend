// One review per company (backend review-rules.ts): hiring process,
// communication and work culture for everyone; benefits only when the company
// told the candidate about them.
export const CATS = [
  { key: 'process', label: 'Hiring process', hint: 'Speed, clarity, fairness' },
  { key: 'comms', label: 'Communication', hint: 'Feedback and tone' },
  { key: 'culture', label: 'Work culture', hint: 'Team, values, atmosphere — as you saw them' },
  {
    key: 'benefits',
    label: 'Benefits',
    hint: 'Anything on top of the salary. Optional — skip if they never told you',
    optional: true,
  },
];

/** The categories to show for a saved review: benefits only when rated (3 or 4 columns). */
export const ratedCats = (cats) => CATS.filter((c) => !c.optional || cats?.[c.key]);

// The stars exactly as the backend saves them (starsFor in review-rules.ts):
// the average of the rated categories. RULE: if the salary minimum wasn't
// honored, the average is rescaled so that a perfect score (5) maps to 3, not
// just clamped to 3.
export const calcStars = (cats, minPay) => {
  if (CATS.some((c) => !c.optional && !cats?.[c.key])) return 0;
  const vals = CATS.map((c) => cats[c.key]).filter((v) => v > 0);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const scaled = minPay === false ? avg * (3 / 5) : avg;
  return Math.round(scaled * 10) / 10;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "5 Dec 2026" from an ISO string or a Date, in the viewer's own time zone. */
export const fmtDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** "5 Dec, 14:30" — for the 48-hour correction window. */
export const fmtDateTime = (value) => {
  const d = new Date(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const REPLY_MAX = 1500;
export const REJOINDER_MAX = 1000;
export const COMMENT_MAX = 2000;
