import React, { useId } from 'react';

/**
 * The Credit coin ("Flat glint", picked 2026-11-28): a flat gold disc with a
 * lighter face and two light streaks across it. Used beside the balance in the
 * navbar and on the Credits page.
 *
 * tone="light" is for a white background (the Credits page balance chip): the
 * same gold reads orange on white, so that coin gets a yellower rim and face
 * to look like the navbar one on its dark tray.
 */
const TONES = {
  dark: { rim: '#E6A93C', face: '#F3C366' },
  light: { rim: '#EEB948', face: '#F6CF75' },
};

const CreditCoin = ({ size = 20, tone = 'dark', className = '' }) => {
  const { rim, face } = TONES[tone] || TONES.dark;
  // Each coin needs its own clip id; useId's colons don't belong in url(#…).
  const clipId = `credit-coin-${useId().replace(/:/g, '')}`;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      style={{ flex: 'none', display: 'block' }}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="16" cy="16" r="15" />
        </clipPath>
      </defs>
      <circle cx="16" cy="16" r="15" fill={rim} />
      <circle cx="16" cy="16" r="11" fill={face} />
      <g clipPath={`url(#${clipId})`}>
        <path d="M4 25L20 1h5L9 25z" fill="#FFFFFF" fillOpacity="0.32" />
        <path d="M11 31L27 7l2.6 2.4L14.4 31z" fill="#FFFFFF" fillOpacity="0.2" />
      </g>
    </svg>
  );
};

export default CreditCoin;
