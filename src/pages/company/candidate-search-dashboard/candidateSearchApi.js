import apiClient from 'lib/apiClient';
import { DEFAULT_SALARY_VIEW, expectedSalaryFrom, rangeView } from 'lib/salaryView';
import { formatLocation, splitLocation } from 'utils/countries';
import { experienceToBackend, toExperienceRange } from 'utils/experienceRange';
import { sectionsFromBackend } from '../../candidate/candidate-profile/candidateApi';

// ---- Enum <-> dashboard filter-value maps ----
// FilterSidebar.jsx keeps the same kebab-case values the page has always
// used; the backend's SearchFiltersDto validates real Prisma enums. Every
// value crossing the wire goes through one of these two maps.
const EDUCATION_FILTER_TO_BACKEND = {
  'high-school': 'HIGH_SCHOOL',
  'associate-degree': 'ASSOCIATE',
  'bachelors-degree': 'BACHELORS',
  'masters-degree': 'MASTERS',
  phd: 'PHD',
};
const EDUCATION_BACKEND_TO_FILTER = Object.fromEntries(
  Object.entries(EDUCATION_FILTER_TO_BACKEND).map(([k, v]) => [v, k])
);
const EDUCATION_LEVEL_RANK = { HIGH_SCHOOL: 1, ASSOCIATE: 2, BACHELORS: 3, MASTERS: 4, PHD: 5 };

const JOB_TYPE_TO_BACKEND = {
  'full-time': 'FULL_TIME',
  'part-time': 'PART_TIME',
  contract: 'CONTRACT',
  freelance: 'FREELANCE',
};
const JOB_TYPE_TO_FRONTEND = Object.fromEntries(
  Object.entries(JOB_TYPE_TO_BACKEND).map(([k, v]) => [v, k])
);

const STATUS_TO_BACKEND = { active: 'ACTIVE', open: 'OPEN' };
const STATUS_TO_FRONTEND = { ACTIVE: 'active', OPEN: 'open', OFF: 'off' };

const WORK_MODE_TO_FRONTEND = { REMOTE: 'Remote', HYBRID: 'Hybrid', ONSITE: 'On-site' };
// The filters' work mode values.
const WORK_MODE_FILTER_TO_BACKEND = { remote: 'REMOTE', hybrid: 'HYBRID', 'on-site': 'ONSITE' };
const WORK_MODE_BACKEND_TO_FILTER = Object.fromEntries(
  Object.entries(WORK_MODE_FILTER_TO_BACKEND).map(([k, v]) => [v, k])
);

// ---- Search ----
// Converts FilterSidebar's dashboard-shape filters object into the
// backend's SearchFiltersDto shape, dropping empty/default values entirely
// (an empty string would fail validators like @IsIn/@IsEnum that only
// @IsOptional bypasses for null/undefined, not '').
// `view` is the salary view the range is typed in (net/gross, month/year, currency).
export function filtersToBackend(filters = {}, view = DEFAULT_SALARY_VIEW) {
  const out = {};
  if (filters.position) out.position = filters.position;
  if (filters.location?.length) out.location = filters.location;
  if (filters.country?.length) out.country = filters.country;
  const experience = experienceToBackend(filters.experience);
  if (experience) out.experience = experience;
  if (filters.education?.length) out.education = filters.education.map((level) => EDUCATION_FILTER_TO_BACKEND[level]).filter(Boolean);
  if (filters.availability) out.availability = filters.availability;
  if (filters.status) out.status = STATUS_TO_BACKEND[filters.status];
  if (filters.skills?.length) out.skills = filters.skills;
  // "Match all" only means something with 2+ picks; "any" is the default
  // and is never sent. (Skill category, certificate family and issuer only
  // narrow a list in the filters, so they're never sent.)
  if (filters.skills?.length >= 2 && filters.skillsMatch === 'all') out.skillsMatch = 'all';
  if (filters.languages?.length) out.languages = filters.languages;
  if (filters.languages?.length >= 2 && filters.languagesMatch === 'all') out.languagesMatch = 'all';
  if (filters.industry?.length) out.industry = filters.industry;
  if (filters.subIndustry?.length) out.subIndustry = filters.subIndustry;
  if (filters.jobType?.length) out.jobType = filters.jobType.map((t) => JOB_TYPE_TO_BACKEND[t]).filter(Boolean);
  if (filters.workMode?.length) out.workMode = filters.workMode.map((m) => WORK_MODE_FILTER_TO_BACKEND[m]).filter(Boolean);
  if (filters.hasCertifications) out.hasCertifications = true;
  if (filters.certName?.length) out.certName = filters.certName;
  if (filters.certName?.length >= 2 && filters.certMatch === 'all') out.certMatch = 'all';
  if (filters.relocationReady) out.relocationReady = true;
  if (filters.travelReady) out.travelReady = true;
  if (filters.salary?.min || filters.salary?.max) {
    // The range's own net/gross and month/year (see lib/salaryView rangeView), in the view's currency.
    const terms = rangeView(filters.salary, view);
    out.salary = {
      ...(filters.salary.min ? { min: String(filters.salary.min) } : {}),
      ...(filters.salary.max ? { max: String(filters.salary.max) } : {}),
      currency: terms.currency,
      basis: terms.basis,
      period: terms.period,
    };
  }
  return out;
}

// Reverse of filtersToBackend — used when a saved filter (stored server-side
// in backend enum shape) is loaded back into FilterSidebar's local state.
export function filtersToFrontend(filters = {}) {
  const out = { ...filters };
  // A list of cities; filters saved before that hold one city as a string.
  if (typeof out.location === 'string') out.location = out.location.trim() ? [out.location.trim()] : [];
  // A From – To range; filters saved before that hold a bucket like "3-5".
  if (out.experience) out.experience = toExperienceRange(out.experience);
  // A list of levels; filters saved before that hold one level as a string.
  if (out.education) out.education = [].concat(out.education).map((level) => EDUCATION_BACKEND_TO_FILTER[level]).filter(Boolean);
  if (out.jobType?.length) out.jobType = out.jobType.map((t) => JOB_TYPE_TO_FRONTEND[t]).filter(Boolean);
  if (out.workMode?.length) out.workMode = out.workMode.map((m) => WORK_MODE_BACKEND_TO_FILTER[m]).filter(Boolean);
  if (out.status) out.status = STATUS_TO_FRONTEND[out.status] || '';
  // The range keeps the net/gross and month/year it was saved in (net per month
  // for filters saved before views existed); the currency goes to savedFilterView.
  if (out.salary) {
    const { basis, period, min = '', max = '' } = out.salary;
    out.salary = min || max ? { min, max, basis: basis || 'NET', period: period || 'MONTH' } : { min: '', max: '' };
  }
  return out;
}

/** The salary view a saved filter's range was typed in; filters saved before views existed were net per month. */
export function savedFilterView(filters = {}) {
  if (!filters.salary) return null;
  return {
    basis: filters.salary.basis || 'NET',
    period: filters.salary.period || 'MONTH',
    currency: filters.salary.currency || 'EUR'
  };
}

/**
 * One batch of cards: `offset` 0 is a new search (it comes with `total`), Load
 * more sends how many cards are already shown (`total` is null then).
 * `filterView`: the salary view the applied salary range was typed in;
 * `sortView`: the one the cards are shown in, what sorting by salary uses. `day`:
 * when the search was made; candidates with the same Match keep that day's order.
 */
export function searchCandidates({ filters, sort, day, offset = 0, limit = 12, filterView = DEFAULT_SALARY_VIEW, sortView = filterView } = {}) {
  const backendFilters = filtersToBackend(filters, filterView);
  const params = { offset, limit, salaryBasis: sortView.basis, salaryPeriod: sortView.period };
  if (sort) params.sort = sort;
  if (day) params.day = day;
  if (Object.keys(backendFilters).length) params.filters = JSON.stringify(backendFilters);
  return apiClient.get('/candidates/search', { params }).then((r) => r.data);
}

/** Where the candidates this company can find live, `[{ city, country }]`: the City filter's suggestions. */
export function listSearchCities() {
  return apiClient
    .get('/candidates/search/cities')
    .then((r) => r.data.map(({ location, country }) => splitLocation(location, country)));
}

/** One candidate's whole anonymized CV, for the preview (the cards carry only what they show). */
export function getSearchCandidate(id) {
  return apiClient.get(`/candidates/search/${id}`).then((r) => r.data);
}

// The CVs already told about today, so going back and forth between cards sends nothing more.
const viewsSent = new Set();

/**
 * Preview CV was opened (Search or Bookmarked): a view in the candidate's "Your
 * reach". The backend keeps one per company and day; this never holds the preview
 * up, and a failure goes unnoticed. Not on getSearchCandidate, which also runs
 * ahead of a preview while the pointer rests on a card.
 */
export function recordCvView(id) {
  const key = `${id}:${new Date().toISOString().slice(0, 10)}`;
  if (!id || viewsSent.has(key)) return;
  viewsSent.add(key);
  apiClient.post(`/candidates/search/${id}/view`).catch(() => viewsSent.delete(key));
}

function highestEducation(education = []) {
  const best = [...education].sort((a, b) => (EDUCATION_LEVEL_RANK[b.level] || 0) - (EDUCATION_LEVEL_RANK[a.level] || 0))[0];
  return best ? EDUCATION_BACKEND_TO_FILTER[best.level] : undefined;
}

// Notice period in days (a month counts as 30), or undefined when not given.
function noticeDays(preferences) {
  if (!preferences?.noticeUnit) return undefined;
  return preferences.noticeUnit === 'DAY' ? preferences.noticeNum
    : preferences.noticeUnit === 'WEEK' ? preferences.noticeNum * 7
    : preferences.noticeNum * 30;
}

// The notice as the candidate gave it ("6 weeks", "Immediately"), for the CV; undefined when not given.
function noticeText(preferences) {
  const n = preferences?.noticeNum;
  if (n == null || !preferences?.noticeUnit) return undefined;
  if (n <= 0) return 'Immediately';
  const unit = String(preferences.noticeUnit).toLowerCase();
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

function availabilityBucket(preferences) {
  const days = noticeDays(preferences);
  if (days === undefined) return undefined;
  if (days <= 0) return 'immediately';
  if (days <= 14) return '2-weeks';
  if (days <= 30) return '1-month';
  return '3-months';
}

function summaryFrom(customSections = []) {
  return customSections.find((s) => s.type === 'summary')?.textContent || '';
}

/**
 * The CV's jobs, newest first as the candidate ordered them. `company` is only
 * there after an unlock (the anonymized row strips it); `description` is the
 * candidate's rich text, sanitized by the backend on save.
 */
function experiencesFrom(experiences = []) {
  return experiences.map((exp) => ({
    id: exp.id,
    role: exp.role || '',
    company: exp.company || undefined,
    startDate: exp.startDate || null,
    endDate: exp.endDate || null,
    location: exp.location || '',
    description: exp.description || '',
    tags: exp.tags || [],
    // Skills the candidate said aren't skills in this job: the filters don't read them from the description.
    dismissedSkills: exp.dismissedSkills || []
  }));
}

/** Anonymized search-result row -> the shape CandidateCard/CandidatePreviewDrawer expect. No name/photo/contact — those only exist post-unlock (see revealedToFrontend). */
export function candidateToFrontend(raw) {
  const prefs = raw.preferences;
  const { city, country } = splitLocation(raw.location, raw.country);
  return {
    id: raw.id,
    name: null,
    avatar: '/assets/images/no_image.png',
    position: raw.roleTitle || '',
    // Cards show just the city; the CV shows "City, Country".
    location: city,
    country,
    locationFull: formatLocation(city, country),
    experience: raw.yearsExperience || 0,
    profileStrength: raw.profileStrength || 0,
    // How well they fit the search (Filter settings → Match); null when it has nothing Match counts.
    matchScore: typeof raw.match === 'number' ? raw.match : null,
    searchStatus: STATUS_TO_FRONTEND[raw.status] || 'active',
    description: summaryFrom(raw.customSections),
    skills: (raw.skills || []).map((s) => s.name),
    // Every job with its description and skills: the CV shows them, and the Skills filter reads them.
    experiences: experiencesFrom(raw.experiences),
    languages: (raw.languages || []).map((l) => ({ name: l.name, level: l.level, note: l.note })),
    education: highestEducation(raw.education),
    // Every level they have, and the notice in days: Bookmarked and Purchased
    // filter on these the way Search's backend does.
    educationLevels: [...new Set((raw.education || []).map((e) => EDUCATION_BACKEND_TO_FILTER[e.level]).filter(Boolean))],
    certificates: raw.certifications || [],
    jobType: prefs?.type ? [JOB_TYPE_TO_FRONTEND[prefs.type]].filter(Boolean) : [],
    workArrangement: prefs?.mode ? WORK_MODE_TO_FRONTEND[prefs.mode] : undefined,
    workMode: prefs?.mode ? WORK_MODE_BACKEND_TO_FILTER[prefs.mode] : '',
    availability: availabilityBucket(prefs),
    noticeDays: noticeDays(prefs),
    noticeText: noticeText(prefs),
    relocationReady: !!prefs?.relocationReady,
    travelReady: !!prefs?.travelReady,
    // All four amounts (net/gross, month/year) and each in EUR; see lib/salaryView.
    expectedSalary: expectedSalaryFrom(prefs),
    // The whole CV (not a search card): its sections in the candidate's order, as the CV editor holds them.
    ...(raw.experiences ? { cvSections: sectionsFromBackend(raw) } : {}),
  };
}

/** Fields revealed by CandidateUnlock.cvSnapshot after a successful unlock — merged onto the anonymized card so the "unlocked" state can show the real name/photo/contact. */
export function revealedToFrontend(snapshot = {}) {
  return {
    name: snapshot.name,
    avatar: snapshot.photoUrl || '/assets/images/no_image.png',
    position: snapshot.roleTitle || '',
    email: snapshot.email || undefined,
    phone: snapshot.phone || undefined,
    linkedin: snapshot.linkedin || undefined,
    links: snapshot.links || [], // none in a CV unlocked before the backend kept them
    company: snapshot.currentEmployerName || undefined,
    // The same jobs, now with the employers' names (and the CV's sections with them).
    ...(snapshot.experiences
      ? { experiences: experiencesFrom(snapshot.experiences), cvSections: sectionsFromBackend(snapshot) }
      : {}),
  };
}

// ---- Unlock ----
/** `view`: the salary view the company accepted the salary clause in (kept with the unlock). */
export function unlockCandidate(candidateId, positionContext, view) {
  return apiClient
    .post('/companies/me/unlocks', {
      candidateId,
      positionContext: positionContext || undefined,
      salaryBasis: view?.basis,
      salaryPeriod: view?.period,
    })
    .then((r) => r.data);
}

// ---- Bookmarks ----
/** `[{ id, candidateId }]`: only which candidates are bookmarked, for the cards' bookmark buttons (not the CVs and notes Bookmarked loads). */
export function listBookmarkIds() {
  return apiClient.get('/companies/me/bookmarks/ids').then((r) => r.data);
}
/** `matchScore`: their Match in the search they're saved from; Bookmarked keeps showing it. */
export function createBookmark(candidateId, matchScore) {
  return apiClient
    .post('/companies/me/bookmarks', { candidateId, ...(typeof matchScore === 'number' ? { matchScore } : {}) })
    .then((r) => r.data);
}
export function removeBookmark(id) {
  return apiClient.delete(`/companies/me/bookmarks/${id}`).then((r) => r.data);
}

// ---- Notes (on a bookmark or a purchase; editing works the same for both) ----
export function updateNote(noteId, text) {
  return apiClient.patch(`/companies/me/notes/${noteId}`, { text }).then((r) => r.data);
}
export function deleteNote(noteId) {
  return apiClient.delete(`/companies/me/notes/${noteId}`).then((r) => r.data);
}

// ---- Saved filters ----
export function listSavedFilters() {
  return apiClient.get('/companies/me/saved-search-filters').then((r) => r.data);
}
export function createSavedFilter(name, filters, view) {
  return apiClient.post('/companies/me/saved-search-filters', { name, filters: filtersToBackend(filters, view) }).then((r) => r.data);
}
export function updateSavedFilter(id, { name, filters, view } = {}) {
  const body = {};
  if (name) body.name = name;
  if (filters) body.filters = filtersToBackend(filters, view);
  return apiClient.patch(`/companies/me/saved-search-filters/${id}`, body).then((r) => r.data);
}
export function deleteSavedFilter(id) {
  return apiClient.delete(`/companies/me/saved-search-filters/${id}`).then((r) => r.data);
}
