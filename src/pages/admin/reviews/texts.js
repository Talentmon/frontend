// The three texts of a review, as the admin names them.
export const TEXT = {
  REVIEW: { short: 'review', name: 'review', writer: 'the candidate' },
  REPLY: { short: 'reply', name: 'company’s reply', writer: 'the company' },
  ANSWER: { short: 'answer', name: 'candidate’s answer', writer: 'the candidate' },
};
export const textOf = (reply) => (!reply ? 'REVIEW' : reply.author === 'COMPANY' ? 'REPLY' : 'ANSWER');

/** What its writer can still do once it is removed. `second`: it was already written again after a removal. */
export const afterRemoval = (what, second, review) => {
  if (what === 'REVIEW') {
    return second ? 'The candidate already rewrote it once, so this is final: they can write a new review only a year from now.' : 'The candidate can rewrite it once.';
  }
  const answer = what === 'REPLY' && review.replies.some((r) => r.author === 'CANDIDATE') ? ' The candidate’s answer goes with it.' : '';
  const who = what === 'REPLY' ? 'The company' : 'The candidate';
  return second
    ? `${who} already wrote it once more, so this is final until the candidate updates the review.${answer}`
    : `${who} can write one new ${TEXT[what].short}.${answer}`;
};
