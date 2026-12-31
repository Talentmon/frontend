// Filters Bookmarked and Purchased share — Search's filters, run in the browser
// on the company's own list. They match the way Search's backend does
// (candidate-search.service.ts), and the lists offer only what the candidates
// on the page actually have, with how many have it.
import { buildBaseSalaryRange, filterByBaseSalary } from 'utils/salaryFilterService';
import { certificationForms, skillCategoryNames, skillNames, subIndustryNames } from 'utils/catalog';
import { allSkillNames, makeSkillMatcher } from 'utils/skillMatch';
import { currencySymbol } from 'utils/currencyService';
import { DEFAULT_SALARY_VIEW, basisWord, periodWord, rangeView, salaryBase } from 'lib/salaryView';
import { EMPTY_EXPERIENCE, experienceActive, inExperienceRange } from 'utils/experienceRange';
import { formatNumber } from 'utils/numbers';

export const COMMON_EMPTY = {
  search: '',
  industry: [],
  subIndustry: [],
  experience: EMPTY_EXPERIENCE, // years, From – To
  // Not a filter: it only narrows the Skills list to pick from (as on Search).
  skillCategory: [],
  skills: [],
  // 'any' / 'all' of 2+ picked skills, languages, certificates.
  skillsMatch: 'any',
  // The currency it's typed in is part of the salary view (lib/salaryView.js).
  salary: { min: '', max: '' },
  languages: [],
  languagesMatch: 'any',
  country: [],
  location: [], // cities
  education: [], // levels; any of them, each exactly
  certificates: [],
  certMatch: 'any',
  candidateStatus: '',
  availability: '',
  jobType: [],
  workMode: [],
  relocationReady: false,
  travelReady: false,
  hasNotes: false
};

// Same values and labels as Search's sidebar (FilterSidebar.jsx).
export const EDUCATION_OPTIONS = [
  { value: 'high-school', label: 'High School' },
  { value: 'associate-degree', label: 'Associate Degree' },
  { value: 'bachelors-degree', label: "Bachelor's Degree" },
  { value: 'masters-degree', label: "Master's Degree" },
  { value: 'phd', label: 'PhD' }
];

export const AVAILABILITY_OPTIONS = [
  { value: 'immediately', label: 'Immediately' },
  { value: '2-weeks', label: 'Within 2 weeks' },
  { value: '1-month', label: 'Within 1 month' },
  { value: '3-months', label: 'Within 3 months' }
];

// Notice of at most this many days (Search: candidate-search.service.ts AVAILABILITY_DAYS).
const AVAILABILITY_DAYS = { immediately: 0, '2-weeks': 14, '1-month': 30, '3-months': 90 };

export const JOB_TYPE_OPTIONS = [
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' }
];

export const WORK_MODE_OPTIONS = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on-site', label: 'On-site' }
];

// As the cards' status badge says it.
export const CANDIDATE_STATUS_OPTIONS = [
  { value: 'active', label: 'Actively searching' },
  { value: 'open', label: 'Open to offers' }
];

export const lower = (value) => String(value || '').trim().toLowerCase();

export const toggleIn = (list = [], value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export const optionLabel = (options, value) => options.find((option) => option.value === value)?.label || value;

/** "From €2.000 net / mo" — the range in the salary view (and currency) it's typed in. */
export const salaryChipLabel = (salary, view = DEFAULT_SALARY_VIEW) => {
  const { min, max } = salary || {};
  // In the range's own net/gross and month/year (lib/salaryView rangeView).
  const terms = rangeView(salary, view);
  const symbol = currencySymbol(terms.currency);
  const prefix = symbol.length > 1 ? `${symbol} ` : symbol;
  const from = min ? `${prefix}${formatNumber(Number(min))}` : '';
  const to = max ? `${prefix}${formatNumber(Number(max))}` : '';
  const range = from && to ? `${from} – ${to}` : from ? `From ${from}` : `Up to ${to}`;
  return `${range} ${basisWord(terms.basis)} / ${periodWord(terms.period)}`;
};

const countBy = (candidates, valuesOf) => {
  const counts = {};
  candidates.forEach((candidate) => {
    new Set(valuesOf(candidate)).forEach((value) => {
      if (value) counts[value] = (counts[value] || 0) + 1;
    });
  });
  return counts;
};

// Names as written on the profiles (the first spelling wins), A–Z.
export const uniqueNames = (names) => {
  const byKey = new Map();
  names.forEach((name) => {
    const text = typeof name === 'string' ? name.trim() : name;
    if (text && !byKey.has(lower(text))) byKey.set(lower(text), text);
  });
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
};

// Counts keyed by the spelling uniqueNames keeps.
const countNames = (candidates, namesOf) => {
  const byKey = countBy(candidates, (c) => namesOf(c).map(lower));
  return (name) => byKey[lower(name)] || 0;
};

// ===== Matching (one candidate against one filter) =====
// Filters picked as a list (the rest are one value).
const LIST_FILTERS = new Set(['education', 'jobType', 'workMode']);

const matchers = {
  country: (c, countries) => countries.some((name) => lower(name) === lower(c?.country)),
  location: (c, places) => places.some((place) => lower(place) === lower(c?.location)),
  education: (c, levels) => levels.some((level) => !!c?.educationLevels?.includes(level)),
  availability: (c, bucket) => typeof c?.noticeDays === 'number' && c.noticeDays <= AVAILABILITY_DAYS[bucket],
  jobType: (c, types) => !!c?.jobType?.some((type) => types.includes(type)),
  workMode: (c, modes) => modes.includes(c?.workMode),
  // Under any of the certificate's names in the catalog
  certificates: (c, names) => {
    const forms = new Set(names.flatMap(certificationForms));
    return !!c?.certificates?.some((cert) => forms.has(lower(cert?.name)));
  },
  candidateStatus: (c, status) => c?.searchStatus === status
};

/** `view`: the salary view (net/gross, month/year, currency) the salary range is typed in. */
export function applyCommonFilters(list, f, view = DEFAULT_SALARY_VIEW) {
  let out = list;
  const keep = (test) => {
    out = out.filter(test);
  };

  // A picked industry covers all its subindustries.
  if (f.industry.length || f.subIndustry.length) {
    keep((c) => c?.industries?.some((name) => f.industry.includes(name)) || c?.subIndustries?.some((name) => f.subIndustry.includes(name)));
  }
  if (experienceActive(f.experience)) keep((c) => inExperienceRange(c?.experience, f.experience));

  // Match any / Match all. A skill counts in Skills, a job's skills or a job's description
  // (utils/skillMatch). A category only narrows the list to pick from, so it filters nothing.
  if (f.skills.length) {
    if (f.skillsMatch === 'all') {
      const each = f.skills.map((name) => makeSkillMatcher([name]));
      keep((c) => each.every((matches) => matches(c)));
    } else {
      keep(makeSkillMatcher(f.skills));
    }
  }

  if (f.salary.min || f.salary.max) {
    // The range's own net/gross and month/year, in the view's currency, at today's
    // rate, the same one the candidates' EUR salaries are at (utils/exchangeRateService).
    const terms = rangeView(f.salary, view);
    const range = buildBaseSalaryRange({ min: f.salary.min, max: f.salary.max, currency: terms.currency });
    out = filterByBaseSalary(out, range, (c) => salaryBase(c?.expectedSalary, terms));
  }

  // A language at one of its picked levels (none picked = any level): any of them, or all with Match all.
  if (f.languages.length) {
    const speaks = (c, entry) =>
      !!c?.languages?.some((language) => lower(language?.name) === lower(entry?.name) && (!entry?.levels?.length || entry.levels.includes(language?.level)));
    keep((c) => (f.languagesMatch === 'all' ? f.languages.every((entry) => speaks(c, entry)) : f.languages.some((entry) => speaks(c, entry))));
  }

  if (f.country.length) keep((c) => matchers.country(c, f.country));
  if (f.location.length) keep((c) => matchers.location(c, f.location));
  if (f.education.length) keep((c) => matchers.education(c, f.education));
  // Any of the certificates, or every one with Match all.
  if (f.certificates.length) {
    keep((c) =>
      f.certMatch === 'all' ? f.certificates.every((name) => matchers.certificates(c, [name])) : matchers.certificates(c, f.certificates)
    );
  }
  if (f.candidateStatus) keep((c) => matchers.candidateStatus(c, f.candidateStatus));
  if (f.availability) keep((c) => matchers.availability(c, f.availability));
  if (f.jobType.length) keep((c) => matchers.jobType(c, f.jobType));
  if (f.workMode.length) keep((c) => matchers.workMode(c, f.workMode));
  if (f.relocationReady) keep((c) => c?.relocationReady);
  if (f.travelReady) keep((c) => c?.travelReady);
  if (f.hasNotes) keep((c) => c?.notes?.length > 0);
  return out;
}

/** How many of the common filters are on (each picked value counts). */
export const commonActiveCount = (f) =>
  [
    f.industry.length + f.subIndustry.length,
    experienceActive(f.experience) ? 1 : 0,
    f.skills.length,
    f.salary.min || f.salary.max ? 1 : 0,
    f.languages.length,
    f.country.length,
    f.location.length,
    f.education.length,
    f.certificates.length,
    f.candidateStatus ? 1 : 0,
    f.availability ? 1 : 0,
    f.jobType.length,
    f.workMode.length,
    f.relocationReady ? 1 : 0,
    f.travelReady ? 1 : 0,
    f.hasNotes ? 1 : 0
  ].reduce((a, b) => a + b, 0);

// ===== What the lists offer =====
export function commonOptions(candidates) {
  const industryCounts = countBy(candidates, (c) => c?.industries || []);
  const subCounts = countBy(candidates, (c) => c?.subIndustries || []);
  // From the Skills section and the jobs' skills.
  const skills = uniqueNames(candidates.flatMap(allSkillNames));
  const skillKeys = new Set(skills.map(lower));
  const countMatching = (options, key) =>
    Object.fromEntries(options.map(({ value }) => [value, candidates.filter((c) => matchers[key](c, LIST_FILTERS.has(key) ? [value] : value)).length]));
  const countriesOf = (c) => (c?.country ? [c.country] : []);
  const locationsOf = (c) => (c?.location?.trim() ? [c.location] : []);
  const certsOf = (c) => (c?.certificates || []).map((cert) => cert?.name).filter(Boolean);
  return {
    total: candidates.length,
    industryCounts,
    subCounts,
    // Each industry with the subindustries the candidates have in it.
    industryTree: Object.keys(industryCounts).sort().map((name) => ({
      name,
      subs: subIndustryNames(name).filter((sub) => subCounts[sub]).sort()
    })),
    skills,
    // Categories holding at least one of those skills.
    skillCategories: skillCategoryNames().filter((category) => skillNames({ categories: [category] }).some((name) => skillKeys.has(lower(name)))),
    languages: uniqueNames(candidates.flatMap((c) => (c?.languages || []).map((language) => language?.name))),
    countries: uniqueNames(candidates.flatMap(countriesOf)),
    countryCount: countNames(candidates, countriesOf),
    // Cities (the candidates' location)
    locations: uniqueNames(candidates.flatMap(locationsOf)),
    locationCount: countNames(candidates, locationsOf),
    certificates: uniqueNames(candidates.flatMap(certsOf)),
    certificateCount: countNames(candidates, certsOf),
    educationCounts: countMatching(EDUCATION_OPTIONS, 'education'),
    availabilityCounts: countMatching(AVAILABILITY_OPTIONS, 'availability'),
    jobTypeCounts: countMatching(JOB_TYPE_OPTIONS, 'jobType'),
    workModeCounts: countMatching(WORK_MODE_OPTIONS, 'workMode'),
    candidateStatusCounts: countMatching(CANDIDATE_STATUS_OPTIONS, 'candidateStatus'),
    relocationCount: candidates.filter((c) => c?.relocationReady).length,
    travelCount: candidates.filter((c) => c?.travelReady).length
  };
}

/** The candidates' skills, narrowed to the picked categories (none picked = all). */
export const skillsInCategories = (skills, categories = []) => {
  if (!categories.length) return skills;
  const inCategories = new Set(skillNames({ categories }).map(lower));
  return skills.filter((name) => inCategories.has(lower(name)));
};

// Changes that also tidy what depends on them.

/** Industries picked; a picked industry covers its subindustries, so they drop out. */
export const withIndustries = (filters, industries) => {
  const covered = new Set(industries.flatMap((name) => subIndustryNames(name)));
  return { ...filters, industry: industries, subIndustry: filters.subIndustry.filter((sub) => !covered.has(sub)) };
};
