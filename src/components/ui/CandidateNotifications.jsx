import NotificationsBell from './NotificationsBell';

// Icon and tint per notification type (the same tints as the company bell).
const TYPE_LOOK = {
  unlock: { icon: 'LockOpen', bg: '#FDF3E1', fg: '#9A6410' },
  'review-contacted': { icon: 'Star', bg: '#FDF3E1', fg: '#9A6410' },
  'review-reply': { icon: 'MessageSquareReply', bg: '#FDF3E1', fg: '#9A6410' },
  'review-removed': { icon: 'Flag', bg: '#FDECEC', fg: '#B42318' },
  'review-reply-removed': { icon: 'Flag', bg: '#FDECEC', fg: '#B42318' },
  'review-report': { icon: 'Flag', bg: '#EEF1F5', fg: '#3E4C5E' },
  // Talentmon hid a profile that didn't look genuine, or showed it again (Admin → Candidates)
  'profile-hidden': { icon: 'EyeOff', bg: '#FDECEC', fg: '#B42318' },
  'photo-removed': { icon: 'ImageOff', bg: '#FDECEC', fg: '#B42318' },
  'profile-shown': { icon: 'Eye', bg: '#E8F6EE', fg: '#1F7A50' },
  // Written by the Talentmon team (Admin → Notifications)
  announcement: { icon: 'Megaphone', bg: '#FDF3E1', fg: '#9A6410' },
  // Your suggestions and Contact support (the same tints as the company bell's suggestions)
  'suggestion-status': { icon: 'Lightbulb', bg: '#EFEBFE', fg: '#5B3FD1' },
  'support-reply': { icon: 'LifeBuoy', bg: '#E8F1FD', fg: '#1F5FAD' },
  'support-closed': { icon: 'LifeBuoy', bg: '#F1F3F6', fg: '#5B6472' },
};

// The link under each notification, named after where it goes.
const ACTION_LABEL = {
  'review-contacted': 'Open My Ratings',
  'review-reply': 'Open My Ratings',
  'review-removed': 'Open My Ratings',
  'review-reply-removed': 'Open My Ratings',
  'review-report': 'Open My Ratings',
  'profile-hidden': 'Contact support',
  'profile-shown': 'Open My CV',
  'suggestion-status': 'View suggestion',
  'support-reply': 'View request',
  'support-closed': 'View request',
};

// The company's name is shown in bold (the backend titles follow these shapes).
const EMPHASIS = {
  unlock: /^()(.+?)( unlocked your profile)$/,
  'review-contacted': /^()(.+?)( marked you as contacted)$/,
  'review-reply': /^()(.+?)( replied to your review)$/,
  'review-removed': /^(Talentmon removed your review of )(.+)$/,
  'review-reply-removed': /^(Talentmon removed your answer to )(.+)$/,
  'suggestion-status': /^(Your suggestion is now )(.+)$/,
};

/** The candidate's bell: their own notifications (GET /notifications), e.g. "Company unlocked your profile". */
const CandidateNotifications = () => (
  <NotificationsBell looks={TYPE_LOOK} actions={ACTION_LABEL} emphasis={EMPHASIS} />
);

export default CandidateNotifications;
