import apiClient from 'lib/apiClient';
import { ACCEPTED_IMAGE_TYPES, resizeImageToWebp } from 'utils/resizeImage';
import { industryNames } from 'utils/catalog';
import { CURRENCY_MAP } from 'utils/currencies';
import { shortDate } from 'utils/formatDate';
import { numberFormat } from 'utils/numbers';
import { registrationNumberProblem } from 'utils/registrationNumber';

/**
 * Fields that must be filled in (and saved) before the company can use
 * search, bookmarks, purchases and credits. Mirrors REQUIRED_COMPANY_FIELDS
 * in the backend's company-profile.ts, which is what actually enforces it —
 * this copy only drives the asterisks, inline errors and the banner labels.
 */
export const REQUIRED_COMPANY_FIELD_LABELS = {
  name: 'Company name',
  foundedYear: 'Year founded',
  email: 'Company email',
  industry: 'Industry',
  size: 'Company size',
  location: 'City',
  country: 'Country',
  hiringCountries: 'Where do you hire?',
  address: 'Address',
  registrationNumber: 'Company registration number',
  description: 'Description',
  salaryViewBasis: 'Salary view: net or gross',
  salaryViewPeriod: 'Salary view: per month or per year',
  salaryViewCurrency: 'Salary view: currency',
  paymentCurrency: 'Payment currency',
};

// Fields on the Filter settings tab (the rest of the profile is on Company information).
export const FILTER_SETTINGS_FIELDS = [
  'salaryViewBasis',
  'salaryViewPeriod',
  'salaryViewCurrency',
  'matchSalaryPreference',
  'matchExperiencePreference',
];

// Filter settings → Match: which end of the salary / experience range ranks
// higher (RangePreference); the backend's default, for a company read before it had these.
const MATCH_DEFAULTS = {
  matchSalaryPreference: 'NONE',
  matchExperiencePreference: 'NONE',
};

// What a company can be charged in at checkout — the currencies Paddle accepts.
// Mirrors PAYMENT_CURRENCIES on the backend (billing-currencies.ts).
export const PAYMENT_CURRENCY_CODES = [
  'EUR', 'USD', 'GBP', 'ARS', 'AUD', 'BRL', 'CAD', 'CHF', 'CLP', 'CNY', 'COP',
  'CZK', 'DKK', 'HKD', 'HUF', 'ILS', 'INR', 'JPY', 'KRW', 'MXN', 'NOK', 'NZD',
  'PEN', 'PLN', 'RUB', 'SEK', 'SGD', 'THB', 'TRY', 'TWD', 'UAH', 'VND', 'ZAR',
];
export const PAYMENT_CURRENCY_OPTIONS = PAYMENT_CURRENCY_CODES.map((code) => ({
  value: code,
  label: `${code} — ${CURRENCY_MAP[code]?.name || code}`,
}));

const MIN_FOUNDED_YEAR = 1800;

/** Inline validation before saving — returns `{ [field]: message }`, empty when the form can be saved. */
export function validateCompany(companyData) {
  const errors = {};
  for (const field of Object.keys(REQUIRED_COMPANY_FIELD_LABELS)) {
    // A list with nothing in it is '' too.
    if (!String(companyData?.[field] ?? '').trim()) errors[field] = 'This field is required.';
  }
  const currentYear = new Date().getFullYear();
  const year = Number(companyData?.foundedYear);
  if (!errors.foundedYear && (!Number.isInteger(year) || year < MIN_FOUNDED_YEAR || year > currentYear)) {
    errors.foundedYear = `Enter a year between ${MIN_FOUNDED_YEAR} and ${currentYear}.`;
  }
  const numberProblem = registrationNumberProblem(companyData?.country, companyData?.registrationNumber);
  if (numberProblem) errors.registrationNumber = numberProblem;
  return errors;
}

export const COMPANY_SIZE_OPTIONS = [
  { value: 'SMALL', label: '1–50 employees' },
  { value: 'MID', label: '51–200 employees' },
  { value: 'LARGE', label: '201–1000 employees' },
  { value: 'ENTERPRISE', label: '1000+ employees' },
];

export const WORK_MODE_OPTIONS = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'On-site' },
];

// ---- Company profile (basics/description/contact/work conditions/benefits) ----
export function getCompany() {
  return apiClient.get('/companies/me').then((r) => r.data);
}
export function updateCompany(patch) {
  return apiClient.patch('/companies/me', patch).then((r) => r.data);
}

/** Maps the backend Company (GET /companies/me shape) onto the frontend `companyData` object. Reads the industry list, so utils/catalog must be loaded first. */
export function companyToFrontend(c) {
  return {
    // Read-only, for the "Preview profile" (logo colour, "On Talentmon since", "Hiring now").
    id: c.id,
    createdAt: c.createdAt || null,
    activelyHiring: !!c.activelyHiring,
    name: c.name || '',
    email: c.email || '',
    website: c.website || '',
    // Industry used to be free text — a value outside the fixed list shows
    // as unselected, so it has to be re-picked from the dropdown.
    industry: industryNames().includes(c.industry) ? c.industry : '',
    size: c.size || '',
    // Size can change once a year after the first pick — the backend enforces it, these drive the hint/confirm.
    savedSize: c.size || '',
    sizeChangeableFrom: c.sizeChangeableFrom || null,
    location: c.location || '',
    foundedYear: c.foundedYear ? String(c.foundedYear) : '',
    pib: c.pib || '',
    country: c.country || '',
    hiringCountries: c.hiringCountries || [],
    logo: c.logoUrl || null,
    description: c.description || '',
    contactEmail: c.contactEmail || '',
    phone: c.phone || '',
    linkedinUrl: c.linkedinUrl || '',
    address: c.address || '',
    workMode: c.workMode || '',
    flexibleHours: !!c.flexibleHours,
    salaryViewBasis: c.salaryViewBasis || '',
    salaryViewPeriod: c.salaryViewPeriod || '',
    salaryViewCurrency: c.salaryViewCurrency || '',
    ...Object.fromEntries(Object.entries(MATCH_DEFAULTS).map(([field, fallback]) => [field, c[field] || fallback])),
    paymentCurrency: c.paymentCurrency || '',
    benefits: c.benefits || [],
    registrationNumber: c.registrationNumber || '',
    profileComplete: !!c.profileComplete,
    missingFields: c.missingFields || [],
  };
}

const emptyToUndefined = (v) => (v === '' ? undefined : v);

/** Builds an UpdateCompanyDto-shaped payload — optional string fields must be `undefined`, not `''`, or class-validator's @IsUrl/@IsEmail reject them. */
export function companyToPayload(companyData) {
  return {
    name: emptyToUndefined(companyData.name),
    website: emptyToUndefined(companyData.website),
    industry: emptyToUndefined(companyData.industry),
    size: emptyToUndefined(companyData.size),
    location: emptyToUndefined(companyData.location),
    foundedYear: companyData.foundedYear ? Number(companyData.foundedYear) : undefined,
    pib: emptyToUndefined(companyData.pib),
    country: emptyToUndefined(companyData.country),
    hiringCountries: companyData.hiringCountries || [],
    description: emptyToUndefined(companyData.description),
    contactEmail: emptyToUndefined(companyData.contactEmail),
    phone: emptyToUndefined(companyData.phone),
    linkedinUrl: emptyToUndefined(companyData.linkedinUrl),
    address: emptyToUndefined(companyData.address),
    workMode: emptyToUndefined(companyData.workMode),
    flexibleHours: !!companyData.flexibleHours,
    salaryViewBasis: emptyToUndefined(companyData.salaryViewBasis),
    salaryViewPeriod: emptyToUndefined(companyData.salaryViewPeriod),
    salaryViewCurrency: emptyToUndefined(companyData.salaryViewCurrency),
    ...Object.fromEntries(Object.keys(MATCH_DEFAULTS).map((field) => [field, emptyToUndefined(companyData[field])])),
    paymentCurrency: emptyToUndefined(companyData.paymentCurrency),
    registrationNumber: emptyToUndefined(companyData.registrationNumber),
    benefits: companyData.benefits || [],
  };
}

// ---- Logo (multipart upload through the backend, same shape as candidate photo upload) ----
// SVG is deliberately not in ACCEPTED_IMAGE_TYPES: it's an XML document a
// browser can execute (<script>, event-handler attributes, <foreignObject>,
// external <use href>), not just pixels — a stored-XSS vector if ever
// served/rendered as a document rather than an <img>. Magic-byte sniffing
// can't close this (a file starting with '<svg>' followed by a script tag
// still "looks like" valid SVG), so the only real fix is not accepting the
// format at all.
export async function uploadCompanyLogo(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WEBP image.');
  }

  let uploadFile;
  try {
    uploadFile = await resizeImageToWebp(file);
  } catch {
    throw new Error('Could not process this image — please try a different one.');
  }

  const form = new FormData();
  form.append('file', uploadFile);
  const { data: company } = await apiClient.post('/companies/me/logo', form);
  return company.logoUrl;
}

// ---- Reputation (read-only) ----
export function getMyReviews() {
  return apiClient.get('/companies/me/reviews').then((r) => r.data);
}
/** The company's one public reply to a review (final; once more if Talentmon removed it). Returns the whole Reputation data again. */
export function replyToReview(id, text) {
  return apiClient.post(`/companies/me/reviews/${id}/reply`, { text }).then((r) => r.data);
}
/** Report a review that breaks a rule. Returns the whole Reputation data again. */
export function reportReview(id, reason, details) {
  return apiClient.post(`/companies/me/reviews/${id}/report`, { reason, details: details || undefined }).then((r) => r.data);
}
/** The same for the candidate's answer to the company's reply. */
export function reportAnswer(id, reason, details) {
  return apiClient.post(`/companies/me/reviews/${id}/rejoinder/report`, { reason, details: details || undefined }).then((r) => r.data);
}

/**
 * Maps `GET /companies/me/reviews` onto the shape ReputationManagementTab and
 * the preview expect. Every number comes from the stars candidates saw when
 * saving (the same ones the public page shows); nothing is recomputed here.
 * No hire date: a company knows when it hired whom, so it would reveal the
 * anonymous author.
 */
export function reviewsToReputationData(data) {
  const reviews = data.reviews || [];
  const exchange = (x) => (x ? { text: x.text, date: shortDate(x.createdAt) } : null);

  return {
    overallRating: data.averageRating,
    totalReviews: data.totalReviews,
    ratingBreakdown: data.ratingBreakdown,
    // Average per category; benefits null until a review rates them (they are optional).
    categoryRatings: data.categories ?? { process: 0, comms: 0, culture: 0, benefits: null },
    benefitsCount: data.benefitsCount ?? 0,
    // null until a review answers it.
    recommendationRate: data.recommendRate ?? null,
    // The counts behind the two rates ("3 of 4 candidates", "3 of 4 reviews") for the preview's rings.
    recommendCount: data.recommendCount ?? null,
    recommendAnswered: data.recommendAnswered ?? null,
    minWageCount: data.minWageCount ?? null,
    // null until the first review — the preview's ring then shows "—", like the public page.
    minWageRate: data.minWageRate ?? null,
    successfulHires: data.hires ?? 0,
    // All of them, newest first — the tab shows two and expands to the rest.
    reviews: reviews.map((r) => ({
      id: r.id,
      // "Hired" comes from the unlock's hire, like on the public page.
      hired: !!r.hired,
      position: r.roleTitle || '',
      department: r.department || '',
      rating: r.stars,
      cats: { process: r.ratingProcess, comms: r.ratingComms, culture: r.ratingCulture, benefits: r.ratingBenefits },
      comment: r.comment || '',
      minWageRespected: r.minWageRespected,
      recommend: r.recommend,
      reviewDate: shortDate(r.createdAt),
      updatedDate: r.revisedAt ? shortDate(r.revisedAt) : '',
      reply: exchange(r.reply),
      rejoinder: exchange(r.rejoinder),
      canReply: !!r.canReply,
      // OPEN: Talentmon is checking it; KEPT: checked, no rule broken.
      reportStatus: r.reportStatus || null,
      // The same for the candidate's answer.
      answerReportStatus: r.rejoinderReportStatus || null,
      // Talentmon removed the company's reply: { label, text, final (no new one either) }.
      replyRemoved: r.replyRemoved || null,
    })),
  };
}

// ---- Team ----
export function listTeam() {
  return apiClient.get('/companies/me/team').then((r) => r.data);
}
export function inviteTeamMember(email) {
  return apiClient.post('/companies/me/team', { email }).then((r) => r.data);
}
/** `{ used, limit }` team accounts (pending invites included) — `limit` null means no cap. */
export function getTeamSeats() {
  return apiClient.get('/companies/me/team/seats').then((r) => r.data);
}
/** New link valid for 7 more days — the previous link stops working. */
export function resendTeamInvite(id) {
  return apiClient.post(`/companies/me/team/${id}/resend`).then((r) => r.data);
}
export function removeTeamMember(id) {
  return apiClient.delete(`/companies/me/team/${id}`).then((r) => r.data);
}
/** `{ moving, overLimit }` — their personal bookmarks that would join the shared list, and how many of those don't fit. */
export function getTransferPreview(id) {
  return apiClient.get(`/companies/me/team/${id}/make-owner`).then((r) => r.data);
}
/** They become the owner, you stay on as a recruiter. Needs your password. */
export function transferOwnership(id, password) {
  return apiClient.post(`/companies/me/team/${id}/make-owner`, { password }).then((r) => r.data);
}

// ---- Login email ----
/** Last step: `emailAddressId` is the Clerk address already verified with the emailed code. Returns `{ email }`. */
export function changeLoginEmail(emailAddressId, password) {
  return apiClient.post('/auth/me/email', { emailAddressId, password }).then((r) => r.data);
}

// ---- Account preferences ----
export function getCompanyPreferences() {
  return apiClient.get('/companies/me/preferences').then((r) => r.data);
}
/** The signed-in team member's own settings (language, security). */
export function updateMyPreferences(patch) {
  return apiClient.patch('/companies/me/preferences/personal', patch).then((r) => r.data);
}

// Credits are priced and paid in EUR only, so there's no billing currency to pick here.
export function companyPreferencesToFrontend(data) {
  return {
    name: data.name || '',
    email: data.email || '',
    language: 'en',
    timezone: data.timezone,
    // The login’s, not the backend’s preferences (CurrentUserContext saveNumberFormat).
    numberFormat: numberFormat(),
    twoFactorEnabled: data.twoFactorEnabled,
  };
}

export function personalPreferencesToPayload(preferences) {
  return {
    name: preferences.name,
    language: 'en',
    timezone: preferences.timezone,
    twoFactorEnabled: preferences.twoFactorEnabled,
  };
}

// ---- Account deletion ----
// Mirrors CompanyDeletionReason on the backend.
export const DELETION_REASONS = [
  { value: 'FOUND_PEOPLE', label: 'We found the people we needed' },
  { value: 'TOO_EXPENSIVE', label: 'Too expensive' },
  { value: 'NOT_ENOUGH_CANDIDATES', label: 'Not enough suitable candidates' },
  { value: 'OTHER_PLATFORM', label: 'We use another platform' },
  { value: 'NEW_PROFILE', label: 'We want to start a new profile' },
  { value: 'OTHER', label: 'Other' },
];

export function getCreditBalance() {
  return apiClient.get('/companies/me/credits/balance').then((r) => r.data?.balance ?? 0);
}

/** Owner only. Needs the owner's password (checked by the backend). */
export function deleteCompanyAccount({ password, reason, comment }) {
  return apiClient
    .delete('/companies/me', { data: { confirm: 'DELETE', password, reason, comment: comment || undefined } })
    .then((r) => r.data);
}
