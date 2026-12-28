// The only grounds for reporting a review, a company's reply or a candidate's answer, and for Talentmon to remove one
// (backend ReviewReportReason; the labels as in review-rules.ts there).
export const REPORT_REASONS = [
  { value: 'INSULTS', label: 'Insults or threats' },
  { value: 'DISCRIMINATION', label: 'Discrimination' },
  { value: 'PERSONAL_DATA', label: 'Personal data' },
  { value: 'SPAM', label: 'Spam or advertising' },
  { value: 'UNRELATED', label: 'Not about this company' },
];
/** The same rules for a reply or an answer. */
export const REPLY_REPORT_REASONS = REPORT_REASONS.map((r) => (r.value === 'UNRELATED' ? { ...r, label: 'Not about the review' } : r));
