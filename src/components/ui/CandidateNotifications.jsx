import NotificationsBell from './NotificationsBell';

// Icon and tint per notification type (the same tints as the company bell).
const TYPE_LOOK = {
  unlock: { icon: 'LockOpen', bg: '#FDF3E1', fg: '#9A6410' },
  'review-contacted': { icon: 'Star', bg: '#FDF3E1', fg: '#9A6410' },
  'review-reply': { icon: 'MessageSquareReply', bg: '#FDF3E1', fg: '#9A6410' },
  'review-removed': { icon: 'Flag', bg: '#FDECEC', fg: '#B42318' },
};

// The link under each notification, named after where it goes.
const ACTION_LABEL = {
  'review-contacted': 'Open My Ratings',
  'review-reply': 'Open My Ratings',
  'review-removed': 'Open My Ratings',
};

// The company's name is shown in bold (the backend titles follow these shapes).
const EMPHASIS = {
  unlock: /^()(.+?)( unlocked your profile)$/,
  'review-contacted': /^()(.+?)( marked you as contacted)$/,
  'review-reply': /^()(.+?)( replied to your review)$/,
  'review-removed': /^(Talentmon removed your review of )(.+)$/,
};

/** The candidate's bell: their own notifications (GET /notifications), e.g. "Company unlocked your profile". */
const CandidateNotifications = () => (
  <NotificationsBell looks={TYPE_LOOK} actions={ACTION_LABEL} emphasis={EMPHASIS} />
);

export default CandidateNotifications;
