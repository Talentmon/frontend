import apiClient from 'lib/apiClient';
import { companyVisual } from '../candidate/companiesApi';

// ---- Dashboard ----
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
export function getCompanies(query) {
  return apiClient.get('/admin/companies', { params: query }).then((r) => r.data);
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
export function updateNotifPrefs(dto) {
  return apiClient.patch('/admin/me/notification-prefs', dto).then((r) => r.data);
}
export function getPlatformSettings() {
  return apiClient.get('/admin/settings').then((r) => r.data);
}
export function updatePlatformSettings(dto) {
  return apiClient.put('/admin/settings', dto).then((r) => r.data);
}
export function listCreditPackages() {
  return apiClient.get('/admin/credit-packages').then((r) => r.data);
}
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
export const eur = (cents) => (cents === null || cents === undefined ? '—' : `€${Math.round(cents / 100).toLocaleString('en-US')}`);
export const eurCents2 = (cents) => `€${((cents || 0) / 100).toFixed(2)}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (d) => MONTHS[new Date(d)?.getMonth()];

// height% for a bar chart column, with a visible floor for zero/near-zero values
export const barHeight = (value, max) => Math.max(max > 0 ? (value / max) * 100 : 0, 4);

export { companyVisual };

// ---- Settings field <-> backend value maps ----
export const TIMEZONE_TO_BACKEND = { be: 'Europe/Belgrade', ld: 'Europe/London' };
export const TIMEZONE_TO_FRONTEND = { 'Europe/Belgrade': 'be', 'Europe/London': 'ld' };

export const CURRENCY_TO_BACKEND = { eur: 'EUR' };
export const CURRENCY_TO_FRONTEND = { EUR: 'eur' };

export const creditValidityToBackend = (value) => (value === 'never' ? null : Number(value));
export const creditValidityToFrontend = (months) => (months ? String(months) : 'never');

export const ROLE_LABEL = { OWNER: 'Owner (full access)', ADMIN: 'Admin', ANALYST: 'Analyst (read-only)' };

// ---- Companies page (directory + returning-company matches) ----
/** status: 'active' | 'deleted'. Returns { items, counts: { active, deleted, pendingMatches }, limit }. */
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

export const COMPANY_SIZE_LABEL = { SMALL: '1–50', MID: '51–200', LARGE: '201–1000', ENTERPRISE: '1000+' };

// Mirrors CompanyDeletionReason (and the company-side DELETION_REASONS labels).
export const DELETION_REASON_LABEL = {
  FOUND_PEOPLE: 'Found the people they needed',
  TOO_EXPENSIVE: 'Too expensive',
  NOT_ENOUGH_CANDIDATES: 'Not enough suitable candidates',
  OTHER_PLATFORM: 'Uses another platform',
  NEW_PROFILE: 'Wants to start a new profile',
  OTHER: 'Other',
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

// ---- Reported reviews (companies' reports of reviews that break the rules) ----
/** status: OPEN (to decide) or RESOLVED (the last 50 decided). */
export function getReviewReports(status = 'OPEN') {
  return apiClient.get('/admin/review-reports', { params: { status } }).then((r) => r.data);
}
export function getOpenReportCount() {
  return apiClient.get('/admin/review-reports/open-count').then((r) => r.data?.open ?? 0);
}
/** decision: REMOVE (takes the review off the company's profile) or KEEP. */
export function resolveReviewReport(id, decision) {
  return apiClient.patch(`/admin/review-reports/${id}`, { decision }).then((r) => r.data);
}
