// Shared look of the company top bar (Header + its credit, bell and profile controls).

// Keyboard focus ring for everything in the bar (src/styles/ui/_header.scss).
export const HEADER_FOCUS = 'ui-bar-focus';

// The slate "tray" the bell, profile and mobile-menu buttons sit in; lighter on hover or while open.
export const headerTray = (open) => (open ? 'ui-bar-tray--open' : 'ui-bar-tray');
