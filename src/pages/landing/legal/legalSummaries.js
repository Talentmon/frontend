// The legal pages as the Help pages and Settings list them: one line each on what's inside.
// Candidates get Terms and Privacy; companies also the Refund Policy (it's about credits).
export const LEGAL_SUMMARIES = {
  terms: {
    href: '/terms-of-service',
    icon: 'ScrollText',
    title: 'Terms of Service',
    text: 'The rules for using Talentmon: accounts, credits and unlocks, the salary clause, reviews and suggestions.',
    short: 'The rules for using Talentmon',
  },
  privacy: {
    href: '/privacy-policy',
    icon: 'ShieldCheck',
    title: 'Privacy Policy',
    text: 'What we collect and why, who we share it with, how long we keep it, and your rights.',
    short: 'What we collect, why, and your rights',
  },
  refund: {
    href: '/refund-policy',
    icon: 'RotateCcw',
    title: 'Refund Policy',
    text: 'When credits can be refunded, what happens with billing errors, and how to report one.',
    short: 'Credits, billing errors and refunds',
  },
};

export const CANDIDATE_LEGAL = ['terms', 'privacy'];
export const COMPANY_LEGAL = ['terms', 'privacy', 'refund'];
