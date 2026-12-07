import NotificationsBell from './NotificationsBell';

// Icon and tint per notification type (the same tints as the company bell).
const TYPE_LOOK = {
  unlock: { icon: 'LockOpen', bg: '#FDF3E1', fg: '#9A6410' },
};

// The company's name is shown in bold (the backend titles follow these shapes).
const EMPHASIS = {
  unlock: /^()(.+?)( unlocked your profile)$/,
};

/** The candidate's bell: their own notifications (GET /notifications), e.g. "Company unlocked your profile". */
const CandidateNotifications = () => (
  <NotificationsBell looks={TYPE_LOOK} emphasis={EMPHASIS} />
);

export default CandidateNotifications;
