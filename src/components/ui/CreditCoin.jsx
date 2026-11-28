import React, { useId } from 'react';

/**
 * The Credit coin ("Flat glint", picked 2026-11-28): a flat gold disc with a
 * lighter face and two light streaks across it. Used beside the balance in the
 * navbar and on the Credits page.
 */
const CreditCoin = ({ size = 20, className = '' }) => {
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
      <circle cx="16" cy="16" r="15" fill="#E6A93C" />
      <circle cx="16" cy="16" r="11" fill="#F3C366" />
      <g clipPath={`url(#${clipId})`}>
        <path d="M4 25L20 1h5L9 25z" fill="#FFFFFF" fillOpacity="0.32" />
        <path d="M11 31L27 7l2.6 2.4L14.4 31z" fill="#FFFFFF" fillOpacity="0.2" />
      </g>
    </svg>
  );
};

export default CreditCoin;
