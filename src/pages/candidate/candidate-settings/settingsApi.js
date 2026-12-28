import apiClient from 'lib/apiClient';

// ---- Account preferences (the time zone; the rest of the row is unused) ----
export function getAccountPreferences() {
  return apiClient.get('/candidates/me/account-preferences').then((r) => r.data);
}
export function updateAccountPreferences(patch) {
  return apiClient.patch('/candidates/me/account-preferences', patch).then((r) => r.data);
}

// ---- Blocked companies ----
export function listBlockedCompanies() {
  return apiClient.get('/candidates/me/blocked-companies').then((r) => r.data);
}
/** Every company on the platform, by name: what the Blocked companies list offers. */
export function listBlockOptions() {
  return apiClient.get('/candidates/me/blocked-companies/options').then((r) => r.data);
}
/** Also takes the candidate off that company's bookmarks. */
export function blockCompany(companyId) {
  return apiClient.post('/candidates/me/blocked-companies', { companyId }).then((r) => r.data);
}
export function removeBlockedCompany(id) {
  return apiClient.delete(`/candidates/me/blocked-companies/${id}`).then((r) => r.data);
}

// ---- Hidden employers (plain free-text, no backend lookup) ----
export function listHiddenEmployers() {
  return apiClient.get('/candidates/me/hidden-employers').then((r) => r.data);
}
export function addHiddenEmployer(employerName) {
  return apiClient.post('/candidates/me/hidden-employers', { employerName }).then((r) => r.data);
}
export function removeHiddenEmployer(id) {
  return apiClient.delete(`/candidates/me/hidden-employers/${id}`).then((r) => r.data);
}

// ---- Unlock log: every company that unlocked the candidate, newest first ----
export function listMyUnlocks() {
  return apiClient.get('/candidates/me/unlocks').then((r) => r.data);
}

/** Everything the candidate put into Talentmon, in one Excel file (a Blob). */
export function getMyData() {
  return apiClient.get('/candidates/me/data', { responseType: 'blob' }).then((r) => r.data);
}

// ---- Account status / deletion ----
/** Same `status` field as the candidate-profile "availability" selector — pausing just sets it to OFF. */
export function pauseAccount() {
  return apiClient.patch('/candidates/me', { status: 'OFF' }).then((r) => r.data);
}
/** Asked in the Delete account dialog (stored as Candidate.deletionReason). */
export const DELETION_REASONS = [
  { value: 'FOUND_JOB', label: 'I found a job' },
  { value: 'NOT_LOOKING', label: "I'm not looking for a job anymore" },
  { value: 'FEW_COMPANIES', label: 'Not enough companies reached out' },
  { value: 'PRIVACY', label: "I'm worried about my privacy" },
  { value: 'NEW_ACCOUNT', label: 'I want to start a new account' },
  { value: 'OTHER', label: 'Other' },
];

/** The password is checked by the backend (wrong one: 400; five wrong in a row: 429 for 15 minutes). */
export function deleteAccount({ password, reason, comment }) {
  return apiClient
    .delete('/candidates/me', { data: { confirm: 'DELETE', password, reason, ...(comment ? { comment } : {}) } })
    .then((r) => r.data);
}

// ---- Sign-in history (one row per sign-in, newest first) ----
export function getSignInHistory() {
  return apiClient.get('/candidates/me/login-history').then((r) => r.data);
}
