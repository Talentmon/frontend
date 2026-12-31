import apiClient from 'lib/apiClient';
import { companyVisual } from '../candidate/companiesApi';
import { centsField, formatNumber } from 'utils/numbers';

// ---- Dashboard ----
/** What an admin has to act on: { matches: { count, names }, suggestions: { company, candidate, newestAt }, reports, support and payments: { count, oldestAt }, disputes: { count, newestAt } }. */
export function getWaiting() {
  return apiClient.get('/admin/waiting').then((r) => r.data);
}
export function getOverview(period) {
  return apiClient.get('/admin/overview', { params: { period } }).then((r) => r.data);
}
export function getPurchases(period) {
  return apiClient.get('/admin/purchases', { params: { period } }).then((r) => r.data);
}
export function getBurn(period) {
  return apiClient.get('/admin/burn', { params: { period } }).then((r) => r.data);
}
export function getSupplyDemand(period) {
  return apiClient.get('/admin/supply-demand', { params: { period } }).then((r) => r.data);
}
/** What companies search for. by: skills, positions, places, languages, industries or certificates. */
export function getSearchDemand({ period, by }) {
  return apiClient.get('/admin/search-demand', { params: { period, by } }).then((r) => r.data);
}
/** The searches themselves, newest first: every company's, or one's. sort: company, found or when. Returns { items, total, page, limit }. */
export function getCompanySearches({ period, companyId, foundNobody, sort, page }) {
  return apiClient.get('/admin/company-searches', { params: { period, companyId, foundNobody, sort: sort?.id, sortDir: sort?.dir, page } }).then((r) => r.data);
}
/** Every company as a customer. sort: { id, dir }, the id a column of moneyColumns. Returns { summary, items, total, … }. */
export function getCompanies({ search, status, sort, limit }) {
  return apiClient.get('/admin/companies', { params: { search: search || undefined, status: status || undefined, sort: sort?.id, sortDir: sort?.dir, limit } }).then((r) => r.data);
}

// Revenue & profit
/** What companies paid, what is left of it, Talentmon's own expenses and the profit; with `months` (12, newest first), `byCategory` and every expense. */
export function getProfit(period) {
  return apiClient.get('/admin/profit', { params: { period } }).then((r) => r.data);
}
/** Every credit purchase of the period. sort: { id, dir }, the newest first without it. Returns { items, total, page, limit }. */
export function getRevenue({ period, sort, page }) {
  return apiClient.get('/admin/revenue', { params: { period, sort: sort?.id, sortDir: sort?.dir, page, limit: 10 } }).then((r) => r.data);
}
/** The period's purchases, expenses and profit in one Excel file (a Blob). */
export function getProfitFile(period) {
  return apiClient.get('/admin/profit/file', { params: { period }, responseType: 'blob' }).then((r) => r.data);
}
/** Adds an expense, or changes the one with this `id`. dto: ExpenseDialog's values. Returns { id }. */
export function saveExpense(id, dto) {
  return (id ? apiClient.patch(`/admin/expenses/${id}`, dto) : apiClient.post('/admin/expenses', dto)).then((r) => r.data);
}
export function deleteExpense(id) {
  return apiClient.delete(`/admin/expenses/${id}`).then((r) => r.data);
}

// ---- Notifications the admin writes ----
/** { receivers: { companies, candidates }, sent: the last 50, the newest first, each with `recipients`, `read` and `withdrawnAt` }. */
export function getAnnouncements() {
  return apiClient.get('/admin/announcements').then((r) => r.data);
}
/** Companies and candidates to write to: [{ kind: 'COMPANY' | 'CANDIDATE', id, name, email }]. */
export function findAccounts(search) {
  return apiClient.get('/admin/announcements/accounts', { params: { search } }).then((r) => r.data);
}
/** dto: { audience, accountId (for one account), title, text }. Returns { id, recipients }. */
export function sendAnnouncement(dto) {
  return apiClient.post('/admin/announcements', dto).then((r) => r.data);
}
export function withdrawAnnouncement(id) {
  return apiClient.post(`/admin/announcements/${id}/withdraw`).then((r) => r.data);
}

// ---- Settings ----
export function getMe() {
  return apiClient.get('/admin/me').then((r) => r.data);
}
export function updateMe(dto) {
  return apiClient.patch('/admin/me', dto).then((r) => r.data);
}
export function getSessions() {
  return apiClient.get('/admin/me/sessions').then((r) => r.data);
}
export function listCreditPackages() {
  return apiClient.get('/admin/credit-packages').then((r) => r.data);
}
/** dto: any of { name, active, popular }. Returns all the packages: only one is the most popular. */
export function updateCreditPackage(id, dto) {
  return apiClient.patch(`/admin/credit-packages/${id}`, dto).then((r) => r.data);
}
/** One currency's price; the backend keeps the Paddle price in step. Returns the package with all its prices. */
export function setCreditPackagePrice(id, currency, priceCents) {
  return apiClient.patch(`/admin/credit-packages/${id}/prices/${currency}`, { priceCents }).then((r) => r.data);
}
export function listAdmins() {
  return apiClient.get('/admin/admins').then((r) => r.data);
}
export function inviteAdmin(dto) {
  return apiClient.post('/admin/admins', dto).then((r) => r.data);
}
export function updateAdminRole(userId, role) {
  return apiClient.patch(`/admin/admins/${userId}/role`, { role }).then((r) => r.data);
}
export function removeAdmin(userId) {
  return apiClient.delete(`/admin/admins/${userId}`).then((r) => r.data);
}

// ---- Formatting helpers ----
/** €892, €757,30 or −€5,45 (or with a dot, as this admin writes them): the cents show when there are any, so amounts that belong together add up. */
export const eur = (cents) =>
  cents === null || cents === undefined
    ? '—'
    : `${cents < 0 ? '−' : ''}€${formatNumber(Math.abs(cents) / 100, { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const eurCents2 = (cents) => `€${centsField(cents || 0)}`;

// "—" until a number is there: a report still loading, or one that failed, must not read as zero.
export const num = (value) => (typeof value === 'number' ? formatNumber(value) : value ?? '—');
export const pct = (value) => (value === null || value === undefined ? '—' : `${value}%`);
export const count = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const share = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

/** How long the Credits last at the pace of the last 30 days. */
export const runwayLabel = (months) => (months === null || months === undefined ? '—' : months < 1 ? '< 1 mo' : `~${num(months)} mo`);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** '2026-12' → 'Dec' and 'Dec 2026'. */
export const monthName = (key) => MONTHS[Number(key.slice(5)) - 1];
export const monthTitle = (key) => `${monthName(key)} ${key.slice(0, 4)}`;

/** Width of a horizontal bar: nothing for zero, and never too thin to see for the rest. */
export const barWidth = (value, max) => `${value > 0 && max > 0 ? Math.max((value / max) * 100, 2) : 0}%`;

export { companyVisual };

export const ROLE_LABEL = { OWNER: 'Owner', ADMIN: 'Admin', ANALYST: 'Analyst' };

// ---- Companies page (directory + returning-company matches) ----
/** status: 'active' (the suspended ones too) | 'suspended' | 'deleted'. Returns { items (each but a deleted one with its `money`, as getCompanies, and its `doubts`: see companies/doubts.jsx), counts: { active, suspended, deleted, pendingMatches }, limit }. */
export function getCompanyDirectory({ status, search }) {
  return apiClient.get('/admin/company-directory', { params: { status, search: search || undefined } }).then((r) => r.data);
}
export function getCompanyMatches() {
  return apiClient.get('/admin/company-matches').then((r) => r.data);
}
export function getPendingMatchCount() {
  return apiClient.get('/admin/company-matches/pending-count').then((r) => r.data?.pending ?? 0);
}
/** Same company — moves the deleted company's reviews. Returns { movedReviews, reviewsReviewedTwice }. */
export function confirmCompanyMatch(id) {
  return apiClient.post(`/admin/company-matches/${id}/confirm`).then((r) => r.data);
}
export function rejectCompanyMatch(id) {
  return apiClient.post(`/admin/company-matches/${id}/reject`).then((r) => r.data);
}

// ---- One company's page (a deleted one has it too) ----
export function getCompanyPage(id) {
  return apiClient.get(`/admin/company-directory/${id}`).then((r) => r.data);
}
/** Every change of its balance, newest first. Returns { items, total, page, limit }. */
export function getCompanyTransactions(id, page) {
  return apiClient.get(`/admin/company-directory/${id}/transactions`, { params: { page } }).then((r) => r.data);
}
/** dto: { amount (negative takes off), reason (the company reads it), expectedBalance (the one on screen) }. Returns { balance }. */
export function correctCompanyCredits(id, dto) {
  return apiClient.post(`/admin/company-directory/${id}/credits`, dto).then((r) => r.data);
}
/** Closes its account to everything but support and deleting it, and takes it off the public pages; the company reads the reason. */
export function suspendCompany(id, reason) {
  return apiClient.post(`/admin/company-directory/${id}/suspend`, { reason }).then((r) => r.data);
}
/** Its own logo; the company is told why. */
export function removeLogo(id, reason) {
  return apiClient.post(`/admin/company-directory/${id}/remove-logo`, { reason }).then((r) => r.data);
}
/** The candidate's photo, off the CVs companies unlocked too; the candidate is told why. */
export function removePhoto(id, reason) {
  return apiClient.post(`/admin/candidate-directory/${id}/remove-photo`, { reason }).then((r) => r.data);
}
/** Looked up in its country's register, and real: no longer marked as possibly fake. */
export function markCompanyChecked(id) {
  return apiClient.post(`/admin/company-directory/${id}/checked`).then((r) => r.data);
}
export function restoreCompany(id) {
  return apiClient.post(`/admin/company-directory/${id}/restore`).then((r) => r.data);
}
/** Asks Paddle about a payment that got no credits, and adds them if it was paid. Returns { paddleStatus, status }. */
export function checkPayment(id) {
  return apiClient.post(`/admin/payments/${id}/check`).then((r) => r.data);
}
/** Payments the automatic checks couldn't finish, and disputes. status: OPEN, or SEEN (the last 50 of each). Returns { payments, disputes }. */
export function getPaymentsToSee(status) {
  return apiClient.get('/admin/payments', { params: { status } }).then((r) => r.data);
}
/** Deletes the account for good, as its owner would. kind: 'company' or 'candidate'. */
export function deleteAccountOf(kind, id, reason) {
  return apiClient.post(`/admin/${kind}-directory/${id}/delete`, { confirm: 'DELETE', reason }).then((r) => r.data);
}
/** kind: 'payments' or 'disputes'. */
export function markSeen(kind, id) {
  return apiClient.post(`/admin/${kind}/${id}/seen`).then((r) => r.data);
}

// ---- Candidates (who companies can find, and one candidate's page) ----
/** show: 'all', a key of CANDIDATE_STATE or 'deleted'. sort: { id, dir }, the newest first without it. Returns { items, total, page, limit, counts, deletionReasons (deleted only) }. */
export function getCandidateDirectory({ show, search, sort, page }) {
  return apiClient.get('/admin/candidate-directory', { params: { show, search: search || undefined, sort: sort?.id, sortDir: sort?.dir, page } }).then((r) => r.data);
}
/** Everything but the CV itself. */
export function getCandidatePage(id) {
  return apiClient.get(`/admin/candidate-directory/${id}`).then((r) => r.data);
}
/** The whole CV, hidden parts too. The backend records each call with the admin who made it: only on a click. */
export function openCandidateCv(id) {
  return apiClient.get(`/admin/candidate-directory/${id}/cv`).then((r) => r.data);
}
/** Out of Search and off every company's bookmarks; the candidate reads the reason. Returns { bookmarksRemoved }. */
export function hideCandidate(id, reason) {
  return apiClient.post(`/admin/candidate-directory/${id}/hide`, { reason }).then((r) => r.data);
}
export function showCandidate(id) {
  return apiClient.post(`/admin/candidate-directory/${id}/show`).then((r) => r.data);
}

// Mirrors candidate-state.ts on the backend: each candidate is in exactly one.
export const CANDIDATE_STATE = {
  inSearch: { label: 'In Search', tone: 'green' },
  incomplete: { label: 'Unfinished CV', tone: 'amber' },
  notLooking: { label: 'Not interested', tone: '' },
  hidden: { label: 'Hidden by choice', tone: '' },
  hiddenByUs: { label: 'Hidden by Talentmon', tone: 'red' },
};

// Mirrors search-ready.ts on the backend: what a CV needs before companies can find it.
const CV_PART_LABEL = {
  basics: 'Basics',
  preferences: 'Work preferences',
  summary: 'Summary',
  language: 'a language',
  experience: 'a job',
};
export const missingParts = (missing) => missing.map((part) => CV_PART_LABEL[part] || part).join(', ');

// Mirrors CandidateDeletionReason (and the candidate-side DELETION_REASONS labels).
const CANDIDATE_DELETION_LABEL = {
  FOUND_JOB: 'Found a job',
  NOT_LOOKING: 'Not looking any more',
  FEW_COMPANIES: 'Not enough companies reached out',
  PRIVACY: 'Worried about privacy',
  NEW_ACCOUNT: 'Wants to start a new account',
  OTHER: 'Other',
  TALENTMON: 'Deleted by Talentmon',
};
/** Every reason they could give, and null: none given. */
export const CANDIDATE_DELETION_REASONS = [...Object.keys(CANDIDATE_DELETION_LABEL), null];
export const candidateDeletionLabel = (reason) => CANDIDATE_DELETION_LABEL[reason] || 'No reason given';

// Mirrors company-status.ts on the backend.
export const COMPANY_STATUS = {
  active: { label: 'Active', tone: 'green', title: 'Bought or unlocked in the last 60 days and has credits' },
  low: { label: 'Low', tone: 'red', title: 'Active, 5 credits or fewer' },
  empty: { label: 'No credits', tone: 'red', title: 'Active, out of credits' },
  dormant: { label: 'Dormant', tone: '', title: 'Bought before, nothing for 60 days' },
  never: { label: 'Never bought', tone: 'blue', title: 'Signed up, hasn’t bought yet' },
};

export const COMPANY_SIZE_LABEL = { SMALL: '1–50', MID: '51–200', LARGE: '201–1000', ENTERPRISE: '1000+' };

// Mirrors CompanyDeletionReason (and the company-side DELETION_REASONS labels).
export const DELETION_REASON_LABEL = {
  FOUND_PEOPLE: 'Found the people they needed',
  TOO_EXPENSIVE: 'Too expensive',
  NOT_ENOUGH_CANDIDATES: 'Not enough suitable candidates',
  OTHER_PLATFORM: 'Uses another platform',
  NEW_PROFILE: 'Wants to start a new profile',
  OTHER: 'Other',
  TALENTMON: 'By Talentmon',
};

// Mirrors company-match.ts on the backend. Strong signals alone create a suggestion.
export const MATCH_SIGNAL_LABEL = {
  EMAIL: 'Same email',
  EMAIL_DOMAIN: 'Same email domain',
  WEBSITE: 'Same website',
  REGISTRATION_NUMBER: 'Same registration no.',
  TAX_ID: 'Same tax ID',
  PHONE: 'Same phone',
  NAME: 'Same name',
  LINKEDIN: 'Same LinkedIn',
  ADDRESS: 'Same address',
  CITY: 'Same city',
  COUNTRY: 'Same country',
  INDUSTRY: 'Same industry',
  SIZE: 'Same size',
  FOUNDED_YEAR: 'Same founding year',
};
export const STRONG_MATCH_SIGNALS = new Set(['EMAIL', 'EMAIL_DOMAIN', 'WEBSITE', 'REGISTRATION_NUMBER', 'TAX_ID', 'PHONE', 'NAME']);

export const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const dateTime = (value) =>
  new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** What the server said went wrong, or `fallback` when it said nothing usable. */
export const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

// ---- Catalogs (Settings → Catalogs): the skills, certificates and industries people choose from ----
/** { skillCategories, skills, certificationFamilies, certifications, industries, typed, sorted }, with where each entry is used. */
export function getAdminCatalog() {
  return apiClient.get('/admin/catalog').then((r) => r.data);
}
/** How many names that are in no list more than one candidate typed. */
export function getTypedCount() {
  return apiClient.get('/admin/catalog/typed-count').then((r) => r.data?.typed ?? 0);
}
/**
 * Adds an entry, or changes the one with this `id`; removes it. `list`: skills, certifications, skill-categories,
 * certification-families, industries or sub-industries. Each answers with the whole catalog as it is after it.
 */
export function saveCatalogEntry(list, id, dto) {
  const request = id ? apiClient.patch(`/admin/catalog/${list}/${id}`, dto) : apiClient.post(`/admin/catalog/${list}`, dto);
  return request.then((r) => r.data);
}
export function removeCatalogEntry(list, id) {
  return apiClient.delete(`/admin/catalog/${list}/${id}`).then((r) => r.data);
}
/** What candidates typed is this skill or certificate under another name. */
export function addCatalogAlias(list, id, name) {
  return apiClient.post(`/admin/catalog/${list}/${id}/aliases`, { name }).then((r) => r.data);
}
/** What candidates typed stays as it is on their CVs, and leaves the "Typed by candidates" list. kind: SKILL or CERTIFICATION. */
export function leaveAsTyped(kind, name) {
  return apiClient.post('/admin/catalog/ignored', { kind, name }).then((r) => r.data);
}
/** Takes back what the app did with a typed name by itself: the name waits under "Typed by candidates" again. */
export function undoSorted(kind, name) {
  return apiClient.post('/admin/catalog/undo-sorted', { kind, name }).then((r) => r.data);
}

// ---- Suggestions ("Your suggestions": the company board and the candidate board) ----
/** Both boards; each row has `board` (COMPANY | CANDIDATE) and its author in `company` or `candidate`. */
export function getSuggestions() {
  return apiClient.get('/admin/suggestions').then((r) => r.data);
}
/** New suggestions on both boards together (the bar's count). */
export function getNewSuggestionCount() {
  return apiClient.get('/admin/suggestions/new-count').then((r) => r.data?.new ?? 0);
}
/** dto: { status?, teamReply? (''/null clears), hidden? }. The author (company or candidate) is notified of a new status or reply. */
export function updateSuggestionAdmin(id, dto) {
  return apiClient.patch(`/admin/suggestions/${id}`, dto).then((r) => r.data);
}
export function deleteSuggestionAdmin(id) {
  return apiClient.delete(`/admin/suggestions/${id}`).then((r) => r.data);
}

// ---- Support requests (Help → Contact support; candidates for now) ----
/** status: OPEN, ANSWERED or CLOSED; all of them without it. */
export function getSupportRequests(status) {
  return apiClient.get('/admin/support', { params: status ? { status } : {} }).then((r) => r.data);
}
export function getOpenSupportCount() {
  return apiClient.get('/admin/support/open-count').then((r) => r.data?.open ?? 0);
}
/** dto: { reply } answers it (once, final), or { status: 'CLOSED' | 'OPEN' } closes or reopens it. The sender gets a bell. */
export function updateSupportRequest(id, dto) {
  return apiClient.patch(`/admin/support/${id}`, dto).then((r) => r.data);
}
export function deleteSupportRequest(id) {
  return apiClient.delete(`/admin/support/${id}`).then((r) => r.data);
}

// ---- Prelaunch or live (Settings → Launch) ----
/** { mode: 'PRELAUNCH' | 'LIVE', opensFrom ('2027-03-29' or null), switchedAt, switchedBy, goal, liveCompanies: [{ id, name, email }] }. */
export function getLaunch() {
  return apiClient.get('/admin/launch').then((r) => r.data);
}
/** Any of mode, opensFrom and liveCompanyIds (all of them, not only the new one); only the Owner. Returns what getLaunch does. */
export function updateLaunch(dto) {
  return apiClient.patch('/admin/launch', dto).then((r) => r.data);
}

// ---- Countries: how each fills up with CVs, and opening Search there ----
/**
 * { mode, opensFrom, mayOpen, goal, paceDays, cvs, newCvs, companies, waiting,
 *   countries: [{ country, cvs, newCvs, goal, companies, waiting, openedAt, openedBy }] }; newCvs: of the last 30 days.
 * What changes something answers with the same.
 */
export function getCountries() {
  return apiClient.get('/admin/countries').then((r) => r.data);
}
/** Whom opening `country` (everything, without one) decides on: { key, companies: [{ …, doubts }] }, the doubtful ones first. */
export function getWaitingCompanies(country) {
  return apiClient.get('/admin/countries/waiting', { params: { country } }).then((r) => r.data);
}
/** dto: { country, leaveOut: ids without the free Credit, key: the list's }. With { given, leftOut } on top; a changed list → 409. */
export function openSearch(dto) {
  return apiClient.post('/admin/countries/open', dto).then((r) => r.data);
}
export function closeCountry(country) {
  return apiClient.post('/admin/countries/close', { country }).then((r) => r.data);
}
export function setCountryGoal(country, goal) {
  return apiClient.patch('/admin/countries/goal', { country, goal }).then((r) => r.data);
}

// ---- Reviews, and the reports of texts that break the rules ----
/**
 * status: OPEN (to decide) or RESOLVED (the last 50 decided). Each has `target`: REVIEW, REPLY (the company's, reported
 * by the candidate) or ANSWER (the candidate's), and `byAdmin` with `admin` when nobody reported it.
 */
export function getReviewReports(status = 'OPEN') {
  return apiClient.get('/admin/review-reports', { params: { status } }).then((r) => r.data);
}
export function getOpenReportCount() {
  return apiClient.get('/admin/review-reports/open-count').then((r) => r.data?.open ?? 0);
}
/** decision: REMOVE (takes the text off the company's profile) or KEEP. */
export function resolveReviewReport(id, decision) {
  return apiClient.patch(`/admin/review-reports/${id}`, { decision }).then((r) => r.data);
}
/** Every review on the companies' profiles, or on one's, newest first. Returns { items: [{ company, review }], total, page, limit, company }. */
export function getAllReviews({ companyId, search, page }) {
  return apiClient.get('/admin/reviews', { params: { companyId: companyId || undefined, search: search || undefined, page } }).then((r) => r.data);
}
/** Removes a text nobody reported: the review, or with `replyId` a reply or an answer under it. reason: a rule it breaks. */
export function removeReviewText(id, { reason, replyId }) {
  return apiClient.post(`/admin/reviews/${id}/remove`, { reason, replyId }).then((r) => r.data);
}
