import apiClient from 'lib/apiClient';
import { companyVisual } from '../companiesApi';

export function getRated() {
  return apiClient.get('/candidates/me/reviews/rated').then((r) => r.data);
}
export function getPending() {
  return apiClient.get('/candidates/me/reviews/pending').then((r) => r.data);
}
export function createReview(payload) {
  return apiClient.post('/candidates/me/reviews', payload).then((r) => r.data);
}
export function updateReview(id, payload) {
  return apiClient.put(`/candidates/me/reviews/${id}`, payload).then((r) => r.data);
}
/** Deletes the review; `availableAgainFrom` says when it can be posted again. */
export function deleteReview(id) {
  return apiClient.delete(`/candidates/me/reviews/${id}`).then((r) => r.data);
}
/** "Did <company> contact you?" — No. Returns the updated "To rate" entry. */
export function markNotContacted(companyId) {
  return apiClient.post('/candidates/me/reviews/not-contacted', { companyId }).then((r) => r.data);
}
/** The one answer to the company's reply (once more if Talentmon removed it). */
export function addRejoinder(id, text) {
  return apiClient.post(`/candidates/me/reviews/${id}/rejoinder`, { text }).then((r) => r.data);
}
/** Reports the company's reply for breaking a rule. */
export function reportReply(id, reason, details) {
  return apiClient.post(`/candidates/me/reviews/${id}/reply/report`, { reason, details: details || undefined }).then((r) => r.data);
}

const withVisual = (row) => ({ ...row, color: companyVisual(row.companyId, row.company)?.color });

export const ratedToFrontend = withVisual;
export const pendingToFrontend = withVisual;

export function ratingFormToPayload({ companyId, cats, minPay, recommend, review }) {
  return {
    ...(companyId ? { companyId } : {}),
    ratingProcess: cats.process,
    ratingComms: cats.comms,
    ratingCulture: cats.culture,
    // Optional: left out (null) when they never told the candidate about benefits.
    ratingBenefits: cats.benefits || null,
    minWageRespected: minPay,
    recommend,
    comment: review?.trim() || null,
  };
}

/** The backend's message, or a fallback. */
export const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};
