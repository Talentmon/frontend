import { interFont, needsScripts } from './fonts';

// Where the lines of a text end. The PDF library fits a line by pulling its words together, up
// to a third of a space, so that one more word gets in. A browser never does that: the word goes
// to the next line. The lines are cut here the browser's way, and the library gets them ready.

/** Where each character of the text starts, in points, or null when it can't be told. */
function offsets(runs, fontSize) {
  const at = [0];
  for (const run of runs) {
    const font = interFont(run.bold ? 700 : 400, run.italic);
    if (!font) return null;
    const { glyphs, positions } = font.layout(run.text, ['tnum'], undefined, undefined, 'ltr');
    const from = at.length - 1;
    glyphs.forEach((glyph, i) => {
      const end = at[at.length - 1] + (positions[i].xAdvance * fontSize) / font.unitsPerEm;
      const letters = glyph.codePoints.reduce((n, code) => n + (code > 0xffff ? 2 : 1), 0);
      for (let n = 0; n < letters; n += 1) at.push(end);
    });
    if (at.length - 1 !== from + run.text.length) return null;
  }
  return at;
}

/** The places a line may end: `end` is after its last letter, `next` where the next one starts. */
function places(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') out.push({ end: i, next: i + 1, always: true });
    else if (text[i] === ' ') out.push({ end: i, next: i + 1 });
    else if (text[i] === '-' && /[^\s-]/.test(text[i - 1] || '') && /\p{L}/u.test(text[i + 1] || '')) out.push({ end: i + 1, next: i + 1 });
  }
  return [...out, { end: text.length, next: text.length, always: true }];
}

/** The runs (richText.js) with a line break wherever a line `width` points wide is full. */
export function breakLines(runs, width, fontSize) {
  const text = runs.map((run) => run.text).join('');
  const at = needsScripts(text) ? null : offsets(runs, fontSize);
  if (!at) return runs;

  const cuts = new Map();
  let start = 0;
  let last = null;
  places(text).forEach((place) => {
    if (last && at[place.end] - at[start] > width) {
      cuts.set(last.end, last.next);
      start = last.next;
    }
    last = place;
    if (place.always) {
      start = place.next;
      last = null;
    }
  });
  if (!cuts.size) return runs;

  let i = 0;
  return runs.map((run) => {
    let out = '';
    for (const unit of run.text.split('')) {
      if (!cuts.has(i)) out += unit;
      else out += cuts.get(i) > i ? '\n' : `\n${unit}`;
      i += 1;
    }
    return { ...run, text: out };
  });
}
