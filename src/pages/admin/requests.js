import { REQUEST_STATUSES, REQUEST_TYPE_BY_VALUE } from '../candidate/candidate-help/supportApi';

// A support request's kind and state, in the words its sender reads them in (Help → Contact support).
const TONE = { OPEN: 'amber', ANSWERED: 'green' };
export const requestStatus = (status) => ({ label: (REQUEST_STATUSES[status] || REQUEST_STATUSES.OPEN).label, tone: TONE[status] });
export const requestType = (type) => (REQUEST_TYPE_BY_VALUE[type] || REQUEST_TYPE_BY_VALUE.OTHER).short;
