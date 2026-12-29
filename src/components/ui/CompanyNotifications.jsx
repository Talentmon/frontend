import NotificationsBell from './NotificationsBell';
import CreditsIcon from './CreditsIcon';

// Icon and tint per notification type.
const TYPE_LOOK = {
  unlock: { icon: 'LockOpen', bg: '#FDF3E1', fg: '#9A6410' },
  'first-credits': { icon: CreditsIcon, bg: '#E7F4EC', fg: '#1C6B45' },
  // The welcome of a company that signs up while Talentmon is still collecting CVs
  prelaunch: { icon: 'Rocket', bg: '#FDF3E1', fg: '#9A6410' },
  // Search opened for it, and the free Credit for its profile
  'search-open': { icon: 'Rocket', bg: '#E7F4EC', fg: '#1C6B45' },
  'free-credit': { icon: 'Gift', bg: '#FDF3E1', fg: '#9A6410' },
  'low-credits': { icon: 'AlertTriangle', bg: '#FDF0E4', fg: '#B5530F' },
  'out-of-credits': { icon: 'AlertTriangle', bg: '#FDECEC', fg: '#B42318' },
  // Money given back for a payment, and a balance Talentmon corrected by hand
  refund: { icon: 'Undo2', bg: '#EEF1F5', fg: '#3E4C5E' },
  'credit-correction': { icon: 'SlidersHorizontal', bg: '#E7F4EC', fg: '#1C6B45' },
  'bookmark-bonus': { icon: 'Bookmark', bg: '#EAF2FE', fg: '#2C5FA8' },
  team: { icon: 'Users', bg: '#EEF1F5', fg: '#3E4C5E' },
  suggestion: { icon: 'Lightbulb', bg: '#EFEBFE', fg: '#5B3FD1' },
  'suggestion-status': { icon: 'Lightbulb', bg: '#EFEBFE', fg: '#5B3FD1' },
  // Talentmon closed the company's account, and opened it again (Admin → Companies)
  'company-suspended': { icon: 'Ban', bg: '#FDECEC', fg: '#B42318' },
  'company-restored': { icon: 'CircleCheck', bg: '#E7F4EC', fg: '#1C6B45' },
  'logo-removed': { icon: 'ImageOff', bg: '#FDECEC', fg: '#B42318' },
  // Written by the Talentmon team (Admin → Notifications)
  announcement: { icon: 'Megaphone', bg: '#FDF3E1', fg: '#9A6410' },
  // Help → Contact support (the same looks as the candidate bell)
  'support-reply': { icon: 'LifeBuoy', bg: '#E8F1FD', fg: '#1F5FAD' },
  'support-closed': { icon: 'LifeBuoy', bg: '#F1F3F6', fg: '#5B6472' },
  review: { icon: 'Star', bg: '#FDF3E1', fg: '#9A6410' },
  'review-updated': { icon: 'Star', bg: '#FDF3E1', fg: '#9A6410' },
  'review-rejoinder': { icon: 'MessageSquareReply', bg: '#FDF3E1', fg: '#9A6410' },
  'review-report': { icon: 'Flag', bg: '#EEF1F5', fg: '#3E4C5E' },
  'review-reply-removed': { icon: 'Flag', bg: '#FDECEC', fg: '#B42318' },
  'review-reminder': { icon: 'CalendarClock', bg: '#EAF2FE', fg: '#2C5FA8' },
};

// The link under each notification, named after where it goes.
const ACTION_LABEL = {
  unlock: 'Open in Purchased',
  'bookmark-bonus': 'Open Bookmarked',
  team: 'Open company profile',
  'low-credits': 'Buy Credits',
  'out-of-credits': 'Buy Credits',
  'first-credits': 'Get Credits',
  prelaunch: 'See an example',
  'search-open': 'Open Search',
  'free-credit': 'Open Search',
  refund: 'View History',
  'credit-correction': 'View History',
  suggestion: 'View suggestion',
  'suggestion-status': 'View suggestion',
  'company-suspended': 'Contact support',
  'company-restored': 'Open Search',
  'support-reply': 'View request',
  'support-closed': 'View request',
  review: 'Open Reputation',
  'review-updated': 'Open Reputation',
  'review-rejoinder': 'Open Reputation',
  'review-report': 'Open Reputation',
  'review-reply-removed': 'Open Reputation',
  'review-reminder': 'Open in Purchased',
};

// The part of the title shown in bold (the backend titles follow these shapes).
const EMPHASIS = {
  unlock: /^(.*? unlocked )(.+)$/,
  'suggestion-status': /^(Your suggestion is now )(.+)$/,
  suggestion: /^(New suggestion · )(.+)$/,
  team: /^()(.+?)( is now the account owner)$/,
};

// Unlocks from before they carried a link still open the Purchased page.
const linkOf = (n) => n?.link || (n?.type === 'unlock' ? '/purchased-profiles' : null);

/**
 * The company's bell: one shared feed for the whole team (GET /notifications).
 * Loading it is also what triggers the bookmark-bonus expiry notices on the
 * backend (BookmarkAllowanceService.reconcile).
 */
const CompanyNotifications = () => (
  <NotificationsBell looks={TYPE_LOOK} actions={ACTION_LABEL} emphasis={EMPHASIS} linkOf={linkOf} />
);

export default CompanyNotifications;
