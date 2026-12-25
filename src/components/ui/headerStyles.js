// Shared look of the top bar (AppHeader, used by the company, candidate and admin sections) and its controls.

// Keyboard focus ring for everything in the bar (src/styles/ui/_header.scss).
export const HEADER_FOCUS = 'ui-bar-focus';

// The slate "tray" the bell, profile and mobile-menu buttons sit in; lighter on hover or while open.
export const headerTray = (open) => (open ? 'ui-bar-tray--open' : 'ui-bar-tray');
