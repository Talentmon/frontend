// How the app writes numbers. Every login picks its own in Settings → Language and region (User.numberFormat on the
// backend): recruiters of one company can be in different countries. Until they pick, the time zone of their computer
// decides. The backend has the same two formats (common/utils/numbers.ts).
//
// Not for averages out of five ("4.5") and percentages ("12.5%"): those have a dot in both (user, 2026-12-31).
//
// Intl's en-US with its signs swapped, not another locale: the texts are English, and a currency's symbol stays in
// front ("€1.234,50").
const SIGNS = {
  DOT: { group: '.', decimal: ',' },
  COMMA: { group: ',', decimal: '.' },
};

/** The choices in Settings. */
export const NUMBER_FORMATS = [
  { value: 'DOT', label: '1.234,50' },
  { value: 'COMMA', label: '1,234.50' },
];

// Europe writes 1.234,50, but for these; most of the rest of the world 1,234.50.
const EUROPE_WITH_COMMA = /\/(London|Belfast|Jersey|Guernsey|Isle_of_Man|Dublin|Gibraltar|Malta|Zurich|Vaduz|Busingen)$/;
const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone || '';
const OF_TIME_ZONE = zone.startsWith('Europe/') && !EUROPE_WITH_COMMA.test(zone) ? 'DOT' : 'COMMA';

let picked = null;

/** The format the signed-in person picked; null when they haven't, or nobody is signed in (CurrentUserContext). */
export const setNumberFormat = (format) => { picked = format ?? null; };

/** 'DOT' or 'COMMA': the one they picked, or the one of their time zone. */
export const numberFormat = () => picked ?? OF_TIME_ZONE;

// The landing pages read the same for everyone: American, like the people and the prices in their examples. The build
// draws them too, where there is no window.
const LANDING = /^\/(landing-page(-candidates)?\/?)?$/;
const signs = () => SIGNS[typeof window === 'undefined' || LANDING.test(window.location.pathname) ? 'COMMA' : numberFormat()];

/** 1234.5 → "1.234,5" or "1,234.5". `options` are Intl.NumberFormat's. */
export const formatNumber = (value, options) => {
  const sign = signs();
  return new Intl.NumberFormat('en-US', options)
    .formatToParts(value)
    .map((part) => sign[part.type] ?? part.value)
    .join('');
};

/**
 * A typed amount of money → cents: "1250", "1.250", "12,50" and "1.250,50", or "1,250" and "1,250.50". One or two
 * digits after either sign are cents, as they can't be thousands. Null when it isn't an amount.
 */
export const toCents = (text) => {
  const [, typed, part = ''] = /^(\d{1,3}(?:[.,]\d{3})+|\d{1,8})(?:[.,](\d{1,2}))?$/.exec(text.trim()) || [];
  const whole = typed?.replaceAll(signs().group, '');
  return whole && /^\d+$/.test(whole) ? Number(whole) * 100 + Number(part.padEnd(2, '0')) : null;
};

/** Cents as they stand in a field: 125050 → "1.250,50", which toCents reads back. */
export const centsField = (cents) => formatNumber(cents / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
