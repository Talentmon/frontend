import { formatNumber } from 'utils/numbers';

// How a country (or the whole world) stands with its CVs: { cvs, goal, newCvs } with newCvs of the last 30 days.

export const number = (n) => formatNumber(n);

export const reached = ({ cvs, goal }) => cvs >= goal;

/** "12%"; "<1%" when there is something, but not that much. */
export const percentOf = ({ cvs, goal }) => {
  const percent = Math.floor((100 * cvs) / goal);
  return cvs > 0 && percent < 1 ? '<1%' : `${percent}%`;
};

const LONG = 24; // months

/** When the goal comes at the pace of the last 30 days: { text, tone }. */
export const goalPace = ({ cvs, goal, newCvs }) => {
  if (cvs >= goal) return { text: 'goal reached', tone: 'green' };
  if (!newCvs) return { text: 'no new CVs in 30 days', tone: 'red' };
  const months = Math.ceil((goal - cvs) / newCvs);
  if (months > LONG) return { text: 'over 2 years to go', tone: 'red' };
  return { text: months === 1 ? 'about a month to go' : `about ${months} months to go` };
};
