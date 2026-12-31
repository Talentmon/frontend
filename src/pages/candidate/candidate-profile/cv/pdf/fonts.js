import { Font } from '@react-pdf/renderer';
import inter400 from './fonts/Inter-400.ttf';
import inter400i from './fonts/Inter-400-italic.ttf';
import inter500 from './fonts/Inter-500.ttf';
import inter600 from './fonts/Inter-600.ttf';
import inter700 from './fonts/Inter-700.ttf';
import inter700i from './fonts/Inter-700-italic.ttf';
import inter800 from './fonts/Inter-800.ttf';
import mono400 from './fonts/JetBrainsMono-400.ttf';
import mono500 from './fonts/JetBrainsMono-500.ttf';
import mono600 from './fonts/JetBrainsMono-600.ttf';
import arabic400 from './fonts/Vazirmatn-400.ttf';
import arabic700 from './fonts/Vazirmatn-700.ttf';

// The CV's fonts, as the app shows it. TTF only: a WOFF2 file breaks the PDF. A file is
// downloaded when a CV first needs it.

Font.register({
  family: 'Inter',
  fonts: [
    { src: inter400, fontWeight: 400 },
    { src: inter400i, fontWeight: 400, fontStyle: 'italic' },
    { src: inter500, fontWeight: 500 },
    { src: inter600, fontWeight: 600 },
    { src: inter700, fontWeight: 700 },
    { src: inter700i, fontWeight: 700, fontStyle: 'italic' },
    { src: inter800, fontWeight: 800 },
  ],
});
Font.register({
  family: 'Mono',
  fonts: [
    { src: mono400, fontWeight: 400 },
    { src: mono500, fontWeight: 500 },
    { src: mono600, fontWeight: 600 },
  ],
});

// How far Inter's letters go above and under their line, in em.
const INTER = { ascent: 0.969, descent: -0.241 };

// Inter has the Latin, Cyrillic, Greek and Vietnamese letters. The other scripts come from
// their own font, only for a CV that holds some: without it they print as wrong characters.
const SCRIPTS = [
  {
    // Vazirmatn: its letters hold their own dots. In a font that draws them apart (Noto Sans
    // Arabic) the PDF puts them beside the letters, and the words can't be copied or searched.
    family: 'Arabic',
    letters: /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufefc]/,
    // An upright font: the slanted style is asked for too when it's inside italic text.
    fonts: [
      { src: arabic400, fontWeight: 400 },
      { src: arabic400, fontWeight: 400, fontStyle: 'italic' },
      { src: arabic700, fontWeight: 700 },
      { src: arabic700, fontWeight: 700, fontStyle: 'italic' },
    ],
  },
];
SCRIPTS.forEach(({ family, fonts }) => Font.register({ family, fonts }));

// Words aren't hyphenated. Only one too long for any line (a web address) is cut.
const LONGEST = 60;
Font.registerHyphenationCallback((word) => (word.length > LONGEST ? word.match(new RegExp(`.{1,${LONGEST / 2}}`, 'gu')) : [word]));

const needed = (text) => SCRIPTS.filter(({ letters }) => letters.test(text));

/** Whether the text has letters Inter doesn't. */
export const needsScripts = (text) => needed(text).length > 0;

async function load(fontFamily, fontWeight, fontStyle) {
  const of = { fontFamily, fontWeight, fontStyle };
  await Font.load(of);
  return Font.getFont(of).data;
}

/** Inter as a font that can be measured (lines.js), or nothing when it isn't loaded. */
export const interFont = (fontWeight, italic) => Font.getFont({ fontFamily: 'Inter', fontWeight, fontStyle: italic ? 'italic' : 'normal' })?.data;

/**
 * Loads what has to be known before a CV's PDF is drawn: the fonts its long texts are measured
 * in, and the other scripts' it needs. Those stand taller than Inter, and a line's own height
 * comes from its tallest font: they take Inter's here, so that a word in Arabic sits on the
 * same line as the rest, as it does on the screen.
 */
export async function loadFonts(text) {
  const styles = /<(em|i)\b/i.test(text) ? ['normal', 'italic'] : ['normal'];
  await Promise.all([
    ...styles.flatMap((style) => [load('Inter', 400, style), load('Inter', 700, style)]),
    ...needed(text).flatMap(({ family, fonts }) =>
      fonts.map(async ({ fontWeight, fontStyle }) => {
        const font = await load(family, fontWeight, fontStyle);
        Object.defineProperty(font, 'ascent', { value: INTER.ascent * font.unitsPerEm, configurable: true });
        Object.defineProperty(font, 'descent', { value: INTER.descent * font.unitsPerEm, configurable: true });
      }),
    ),
  ]);
}

/** The font families a CV's text needs: its first, then the ones for other scripts in it. */
export function familiesFor(text) {
  const others = needed(text).map(({ family }) => family);
  return { sans: ['Inter', ...others], mono: ['Mono', ...others] };
}
