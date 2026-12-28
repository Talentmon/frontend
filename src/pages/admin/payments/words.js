import { count } from '../adminApi';

// Paddle's words for money going back, in ours: what happened, and its state once Paddle approved it.
export const ADJUSTMENT = {
  refund: { what: 'Refund', label: 'Refunded' },
  credit: { what: 'Refund', label: 'Refunded' },
  chargeback: { what: 'Dispute', label: 'Disputed', tone: 'red' },
  chargeback_warning: { what: 'Warning of a dispute', label: 'Warning', tone: 'amber' },
  chargeback_reverse: { what: 'Dispute won', label: 'Won back', tone: 'green' },
  chargeback_warning_reverse: { what: 'Warning withdrawn', label: 'Withdrawn', tone: 'green' },
  credit_reverse: { what: 'Refund undone', label: 'Undone' },
};
const NOT_APPROVED = {
  pending_approval: { label: 'Waiting for Paddle', tone: 'amber' },
  rejected: { label: 'Refused by Paddle' },
  reversed: { label: 'Undone' },
};
export const adjustmentState = ({ action, status }) => NOT_APPROVED[status] || ADJUSTMENT[action] || { label: status };

/** What a refund in full took off the balance. */
export const creditsBack = ({ creditsTakenBack: back, credits }) =>
  back === credits ? `Its ${count(credits, 'credit')} came off the balance.` : `${back} of its ${count(credits, 'credit')} came off the balance: the rest was already spent.`;

/** What came of asking Paddle about a payment that waits unpaid (checkPayment). */
export const paddleAnswer = ({ status, paddleStatus }) => {
  if (status === 'SUCCEEDED') return 'Paddle has it paid, so its credits are on the balance now.';
  if (paddleStatus === 'completed') return 'Paddle has it paid, but the credits couldn’t be added. Correct the balance on the company’s page.';
  if (paddleStatus === 'paid') return 'Paddle took the money but hasn’t finished the payment yet. Its credits come once it does.';
  return 'Paddle says this checkout was never paid, so there is nothing to add.';
};
