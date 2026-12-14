// The company page's line icons, as drawn in the 2026-12-13 "CandCompanyAbout"
// design, also on the company's own Reputation settings ("CompanyReputation").
// They take the text colour (currentColor) unless a style sets one.

const Line = ({ size, width = 1.9, children }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flex: 'none' }}
  >
    {children}
  </svg>
);

export const BackIcon = ({ size = 15 }) => (
  <Line size={size} width={2.2}><path d="M19 12H5M11 6l-6 6 6 6" /></Line>
);

export const ArrowIcon = ({ size = 15 }) => (
  <Line size={size} width={2.2}><path d="M5 12h14M13 6l6 6-6 6" /></Line>
);

export const BuildingIcon = ({ size = 15, width }) => (
  <Line size={size} width={width}>
    <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
    <path d="M16 9h2a2 2 0 0 1 2 2v10" />
    <path d="M8 7h4M8 11h4M8 15h4" />
    <path d="M2 21h20" />
  </Line>
);

export const PinIcon = ({ size = 15, width }) => (
  <Line size={size} width={width}>
    <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
    <circle cx="12" cy="11" r="2.2" />
  </Line>
);

export const PeopleIcon = ({ size = 15 }) => (
  <Line size={size}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" />
    <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 13.9c1.9.6 3 2.4 3 5.1" />
  </Line>
);

export const ClockIcon = ({ size = 13, width = 2 }) => (
  <Line size={size} width={width}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Line>
);

// Work mode in the header: a house for remote and hybrid, a briefcase on site.
export const HomeIcon = ({ size = 15 }) => (
  <Line size={size}>
    <path d="M4 11l8-6.5 8 6.5" />
    <path d="M6 9.5V20h12V9.5" />
    <path d="M10 20v-5h4v5" />
  </Line>
);

export const BriefcaseIcon = ({ size = 15 }) => (
  <Line size={size}>
    <rect x="3" y="7" width="18" height="13" rx="2.5" />
    <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
    <path d="M3 12.5h18" />
  </Line>
);

export const CalendarIcon = ({ size = 19, width }) => (
  <Line size={size} width={width}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Line>
);

export const HiredIcon = ({ size = 19 }) => (
  <Line size={size}>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3.5 20c0-3.6 2.9-6.2 6.5-6.2 1.3 0 2.5.3 3.5.9" />
    <path d="M15.5 18l2 2 4-4.5" />
  </Line>
);

export const ThumbUpIcon = ({ size = 18, width = 2 }) => (
  <Line size={size} width={width}>
    <path d="M7 10v11" />
    <path d="M14 5.9 13 10h5.8a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 17.4 21H7V10l4.2-6.3A1.6 1.6 0 0 1 14 5.9z" />
    <path d="M3 10h4v11H3z" />
  </Line>
);

// The thumb up turned over.
export const ThumbDownIcon = ({ size = 13 }) => (
  <Line size={size} width={2}>
    <g transform="rotate(180 12 12)">
      <path d="M7 10v11" />
      <path d="M14 5.9 13 10h5.8a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 17.4 21H7V10l4.2-6.3A1.6 1.6 0 0 1 14 5.9z" />
      <path d="M3 10h4v11H3z" />
    </g>
  </Line>
);

export const DollarIcon = ({ size = 18 }) => (
  <Line size={size} width={2}>
    <path d="M12 2.5v19" />
    <path d="M16.8 6.6c-.9-1.4-2.6-2.1-4.8-2.1-2.8 0-4.6 1.4-4.6 3.4 0 4.7 9.6 2.6 9.6 7.3 0 2.1-2 3.5-5 3.5-2.4 0-4.3-.9-5.2-2.5" />
  </Line>
);

export const CardIcon = ({ size = 16 }) => (
  <Line size={size}>
    <rect x="3" y="6" width="18" height="14" rx="2.5" />
    <path d="M3 10h18" />
    <path d="M16 15h2" />
  </Line>
);

export const CheckIcon = ({ size = 15 }) => (
  <Line size={size} width={2.6}><path d="M5 12.5l4.2 4.2L19 7" /></Line>
);

export const GlobeIcon = ({ size = 17 }) => (
  <Line size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
  </Line>
);

export const MailIcon = ({ size = 17 }) => (
  <Line size={size}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M4 7l8 6 8-6" />
  </Line>
);

export const PhoneIcon = ({ size = 17 }) => (
  <Line size={size}>
    <path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </Line>
);

export const DocIcon = ({ size = 14 }) => (
  <Line size={size}>
    <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </Line>
);

export const PersonIcon = ({ size = 18, width }) => (
  <Line size={size} width={width}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Line>
);

export const CommentIcon = ({ size = 15 }) => (
  <Line size={size} width={2}>
    <path d="M20 14.5a2.5 2.5 0 0 1-2.5 2.5H9l-5 4V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5z" />
  </Line>
);

// The review categories' tiles on the company's Reputation settings.
export const ListCheckIcon = ({ size = 15 }) => (
  <Line size={size}>
    <path d="M10 6h10M10 12h10M10 18h10" />
    <path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5" />
  </Line>
);

export const GiftIcon = ({ size = 15 }) => (
  <Line size={size}>
    <rect x="3.5" y="8" width="17" height="4" rx="1" />
    <path d="M5 12v8h14v-8M12 8v12" />
    <path d="M12 8c-1.5-3-5-3.5-5-1.2C7 8 9 8 12 8zM12 8c1.5-3 5-3.5 5-1.2C17 8 15 8 12 8z" />
  </Line>
);

// Reply to and report a review.
export const ReplyIcon = ({ size = 15 }) => (
  <Line size={size} width={2.1}>
    <path d="M9 7 4 12l5 5" />
    <path d="M4 12h10a6 6 0 0 1 6 6v1" />
  </Line>
);

export const SendIcon = ({ size = 15 }) => (
  <Line size={size} width={2.1}>
    <path d="M21 3 10.5 13.5" />
    <path d="M21 3l-6.5 18-4-7.5L3 9.5z" />
  </Line>
);

export const FlagIcon = ({ size = 14, width = 2 }) => (
  <Line size={size} width={width}>
    <path d="M5 21V4" />
    <path d="M5 4h11l-2 4 2 4H5" />
  </Line>
);

export const InfoIcon = ({ size = 14 }) => (
  <Line size={size} width={2}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8v.01" />
  </Line>
);

export const ChevronIcon = ({ size = 13 }) => (
  <Line size={size} width={2.4}><path d="M6 9l6 6 6-6" /></Line>
);

export const LockIcon = ({ size = 12 }) => (
  <Line size={size} width={2.4}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Line>
);

/** The filled green circle with a white tick: salary minimum honored. */
export const HonoredIcon = ({ size = 16 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ flex: 'none' }}>
    <circle cx="12" cy="12" r="10" fill="#2E9E63" />
    <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Its red counterpart with a white cross: not honored. */
export const NotHonoredIcon = ({ size = 16 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ flex: 'none' }}>
    <circle cx="12" cy="12" r="10" fill="#D14343" />
    <path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
