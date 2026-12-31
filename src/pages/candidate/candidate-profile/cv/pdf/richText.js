import { isRichText } from 'utils/richText';
import { webUrl } from '../CvParts';

// The candidate's rich text (the CV editor's HTML, sanitized by the backend: p, br, strong, b,
// em, i, u, ul, ol, li, a, span) as a flat list the PDF can lay out and break between pages:
//   { kind: 'text' | 'item', marker, level, runs: [{ text, bold, italic, underline, href }] }
// A PDF knows nothing of HTML, so this is its only way in.

// Emoji have no letters in the CV's fonts and would print as empty boxes. The signs Inter has
// (arrows, bullets, check marks, stars) stay.
const EMOJI = /[\u{1f000}-\u{1faff}\u{e0020}-\u{e007f}\u231a\u231b\u23e9-\u23fa\u2614-\u2660\u2662-\u2664\u2666-\u269f\u26a1-\u2712\u2714-\u2716\u2718-\u2755\u2757-\u2763\u2765-\u277f\u2795-\u27bf\u2b1b\u2b1c\u2b50\u2b55](?:\u200d(?=[\u{1f000}-\u{1faff}\u2600-\u27bf]))?|\ufe0f/gu;

/** Any text of the CV as the PDF writes it. */
export const clean = (value) =>
  String(value ?? '')
    .replace(EMOJI, '')
    .replace(/ {2,}/g, ' ');

const BLOCKS = new Set(['P', 'DIV', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);

/** Line starts and ends lose their spaces, as on a web page; a paragraph with no words is null. */
function trimmed(runs) {
  const out = [];
  for (const run of runs) {
    const last = out[out.length - 1];
    let text = run.text;
    if (!last || /[\s]$/.test(last.text)) text = text.replace(/^[ ]+/, '');
    if (last && /^\n/.test(text)) last.text = last.text.replace(/[ ]+$/, '');
    if (text) out.push({ ...run, text });
  }
  while (out.length) {
    const last = out[out.length - 1];
    last.text = last.text.replace(/[ \n]+$/, '');
    if (last.text) break;
    out.pop();
  }
  return out.length ? out : null;
}

export function richBlocks(html) {
  const source = String(html ?? '');
  if (!isRichText(source)) {
    // Older CVs hold plain text with its own line breaks.
    return source
      .split(/\r?\n/)
      .map((line) => clean(line.replace(/\s+/g, ' ')).trim())
      .reduce((out, line) => (line || out.length ? [...out, { kind: 'text', plain: true, runs: [{ text: line || ' ' }] }] : out), [])
      .reduceRight((out, block) => (out.length || block.runs[0].text !== ' ' ? [block, ...out] : out), []);
  }

  const out = [];
  let runs = [];
  let item = null; // the list item being read: its marker shows once, on its first line
  const flush = () => {
    const text = trimmed(runs);
    runs = [];
    if (!text) return;
    out.push(item ? { kind: 'item', ...item, runs: text } : { kind: 'text', runs: text });
    if (item) item = { ...item, marker: '' };
  };
  const walk = (node, style, level) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        const text = clean(child.nodeValue.replace(/[ \t\r\n]+/g, ' '));
        if (text) runs.push({ ...style, text });
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = child.tagName;
      if (tag === 'BR') {
        runs.push({ ...style, text: '\n' });
        continue;
      }
      if (tag === 'UL' || tag === 'OL') {
        flush();
        const outer = item;
        let n = 0;
        for (const li of child.children) {
          if (li.tagName !== 'LI') continue;
          n += 1;
          item = { marker: tag === 'OL' ? `${n}.` : '•', ordered: tag === 'OL', level, first: n === 1 };
          walk(li, style, level + 1);
          flush();
        }
        item = outer;
        continue;
      }
      const block = BLOCKS.has(tag);
      if (block) flush();
      const href = tag === 'A' ? webUrl(child.getAttribute('href')) : null;
      walk(
        child,
        {
          ...style,
          ...(tag === 'STRONG' || tag === 'B' ? { bold: true } : {}),
          ...(tag === 'EM' || tag === 'I' ? { italic: true } : {}),
          ...(tag === 'U' ? { underline: true } : {}),
          ...(href ? { href } : {}),
        },
        level,
      );
      if (block) flush();
    }
  };
  // An inert document: nothing in it runs or loads.
  walk(new DOMParser().parseFromString(source, 'text/html').body, {}, 0);
  flush();
  return out;
}
