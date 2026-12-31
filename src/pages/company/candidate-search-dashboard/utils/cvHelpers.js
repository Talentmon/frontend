import { basisWord, formatSalaryAmount, periodWord, salaryForView } from 'lib/salaryView';
import { contactGroups } from '../../../candidate/candidate-profile/cv/CvParts';

// Helpers for the CV preview drawer, and for the PDF of the CV it shows.

export const educationLabels = {
  'high-school': 'High School',
  'associate-degree': 'Associate Degree',
  'bachelors-degree': "Bachelor's Degree",
  'masters-degree': "Master's Degree",
  phd: 'PhD'
};

export const availabilityLabels = {
  immediately: 'Available Immediately',
  '2-weeks': '2 weeks notice period',
  '1-month': '1 month notice period',
  '3-months': '3 months notice period'
};

// A candidate's salary is shown through lib/salaryView (net/gross, month/year).

export const jobTypeLabels = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  freelance: 'Freelance'
};

/** The candidate's contacts as the CV groups them; only the ones they gave. */
export const cvContacts = (candidate) =>
  contactGroups({ email: candidate?.email, phone: candidate?.phone, linkedin: candidate?.linkedin, links: candidate?.links });

/**
 * The work preferences strip (CvPrefs' items). The salary is as the cards show it, in the
 * company's view (the Salary filter: net or gross, month or year): it changes with the filter,
 * never on a click (user, 2026-12-16).
 */
export function cvPrefs(candidate, salaryView) {
  // Purchased profiles already carry a formatted work arrangement/notice
  // string (workArrangement/notice) instead of the search dashboard's raw
  // jobType/availability codes — prefer those when present.
  const workMode = candidate?.workArrangement
    || (candidate?.jobType?.includes('remote') ? 'Remote' : 'On-site');
  const workType = candidate?.jobType
    ?.map((t) => jobTypeLabels?.[t])
    ?.find(Boolean) || 'Full-time';
  // The notice as the candidate gave it ("6 weeks"); older data only has the bucket.
  const availabilityLabel = candidate?.noticeText
    || candidate?.notice
    || (candidate?.availability && (availabilityLabels?.[candidate?.availability] || candidate?.availability));
  const salary = salaryForView(candidate?.expectedSalary, salaryView);
  return [
    { label: 'Work mode', value: workMode },
    { label: 'Type', value: workType },
    {
      label: 'Salary minimum',
      value: salary ? formatSalaryAmount(salary) : '—',
      unit: salary ? `${basisWord(salary.basis)} / ${periodWord(salary.period, 'long')}` : '',
      gold: true
    },
    availabilityLabel && { label: 'Availability', value: availabilityLabel }
  ].filter(Boolean);
}

/**
 * The sections under the work preferences, in the order the CV shows them: the Summary on top,
 * then the rest in the candidate's order.
 */
export function cvBodySections(candidate) {
  const sections = (candidate?.cvSections || []).filter((sec) => sec.type !== 'preferences');
  return [...sections.filter((sec) => sec.type === 'summary'), ...sections.filter((sec) => sec.type !== 'summary')];
}
