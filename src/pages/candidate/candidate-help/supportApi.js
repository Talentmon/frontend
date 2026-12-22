import apiClient from 'lib/apiClient';

// Help → Contact support (user, 2026-12-22): one form, the kind of request picked in it,
// answered once by the Talentmon team (backend support module). Candidates and companies
// use the same routes; a company's requests are the whole team's.

export const REQUEST_TYPES = [
  { value: 'PROBLEM', label: 'Something doesn’t work', short: 'Problem', icon: 'Bug' },
  { value: 'QUESTION', label: 'A question', short: 'Question', icon: 'MessageCircleQuestion' },
  { value: 'BILLING', label: 'Credits or payments', short: 'Billing', icon: 'CreditCard' },
  { value: 'ACCOUNT', label: 'My account', short: 'Account', icon: 'UserRound' },
  { value: 'PRIVACY', label: 'Privacy or my data', short: 'Privacy', icon: 'ShieldCheck' },
  { value: 'OTHER', label: 'Something else', short: 'Other', icon: 'MessageSquare' },
];
export const REQUEST_TYPE_BY_VALUE = Object.fromEntries(REQUEST_TYPES.map((t) => [t.value, t]));

/** The kinds each side picks from (backend support-rules.ts): Billing is for companies only. */
export const typesFor = (side) => (side === 'COMPANY' ? REQUEST_TYPES : REQUEST_TYPES.filter((t) => t.value !== 'BILLING'));

export const REQUEST_STATUSES = {
  OPEN: { label: 'Waiting for our team', tone: 'open' },
  ANSWERED: { label: 'Answered', tone: 'answered' },
  CLOSED: { label: 'Closed', tone: 'closed' },
};

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 2000;

export const listMyRequests = () => apiClient.get('/support').then((r) => r.data);
export const sendRequest = (dto) => apiClient.post('/support', dto).then((r) => r.data);
