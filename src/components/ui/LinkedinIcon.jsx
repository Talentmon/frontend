import React from 'react';

/**
 * The LinkedIn mark, sized and coloured like a lucide icon. AppIcon draws it for
 * name="Linkedin": lucide 1 dropped its brand icons, so this keeps the exact drawing
 * lucide-react 0.484 had (ISC licence), with lucide's default stroke.
 */
const LinkedinIcon = ({ size = 24, strokeWidth = 2, color = 'currentColor', className = '', ...props }) => (
  <svg
    aria-hidden="true"
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`lucide lucide-linkedin ${className}`.trim()}
    {...props}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export default LinkedinIcon;
