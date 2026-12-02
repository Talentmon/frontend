import React from 'react';
import { cn } from '../../utils/cn';

// Two coins, the front one with a rim (the 2026-11-28 "Two coins" navbar
// design), drawn like a lucide icon.
const CreditsIcon = ({ size = 16, strokeWidth = 2, className = '' }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={cn('ui-credits-icon', className)}
  >
    <circle cx="9.5" cy="14.5" r="6.5" />
    <circle cx="9.5" cy="14.5" r="2.6" />
    <path d="M8.1 8.1A6.5 6.5 0 1 1 15.9 15.9" />
  </svg>
);

export default CreditsIcon;
