import React from 'react';

/**
 * Talentmon's shopping cart, sized and coloured like a lucide icon. AppIcon
 * draws it for name="ShoppingCart", so every cart in the app is this one.
 *
 * The user's own drawing (2026-11-28), option C of the variants: a mesh basket
 * (two upright lines and one across) and no line under it, the wheels right
 * below the basket. 1.8 lines and 1.5 wheels keep it clear at button size (17px).
 * Without the line under it the drawing only fills the top of the box, so it's
 * moved down 1.7 to sit centred beside a label.
 */
const WHEEL_R = 1.5;

const CartIcon = ({ size = 24, strokeWidth = 1.8, color = 'currentColor', className = '', ...props }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <g transform="translate(0 1.7)">
      {/* Handle and the back leg, down to the basket's bottom */}
      <path d="M2.7 3.6H4.2Q5.25 3.6 5.45 4.65L6.95 12.6" />
      {/* Basket */}
      <path d="M5.45 4.65H20.2Q21.35 4.65 21.15 5.8L20.4 10.4Q20.05 12.6 17.8 12.6H6.95" />
      {/* Mesh */}
      <path d="M10.6 4.65V12.6M15.6 4.65V12.6M6.2 8.6H20.8" />
      <circle cx="9.4" cy="16.4" r={WHEEL_R} fill={color} stroke="none" />
      <circle cx="17.2" cy="16.4" r={WHEEL_R} fill={color} stroke="none" />
    </g>
  </svg>
);

export default CartIcon;
