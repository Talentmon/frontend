/** The pace of everything that opens in a page: a soft start and a soft end (Collapse.scss has the same curve). */
export const SLIDE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

/**
 * How long a slide takes for content this tall: short ones and long ones move at about the
 * same pace (user, 2026-12-17: "baš dobar smooth, izjednačen"), 240–480 ms.
 */
export const slideTime = (height) => Math.round(Math.min(480, Math.max(240, 190 + Math.sqrt(height) * 8.5)));

/** On a ContentSwap or an Unfold while it moves its content: a LiveList in there leaves it to them. */
export const MOVING = 'data-moving';
