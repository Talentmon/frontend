// The CV editor writes rich text: HTML from a contentEditable, sanitized by the backend on save
// (sanitizeRichText). Older or seeded CVs can hold plain text instead.

const TAG = /<\/?[a-z][^>]*>/i;

/** Holds HTML tags (the editor's rich text), not plain text. */
export const isRichText = (text) => TAG.test(String(text || ''));

// Where a paragraph, line or list item ends: a space goes there, so the words don't run together.
const BLOCK_END = /<\/(p|div|li|ul|ol|h[1-6])>|<br\s*\/?>/gi;

/**
 * Rich text as one line of plain text, for a card's few clamped lines: no tags, paragraphs and
 * list items joined by a space, "&amp;" and "&nbsp;" read as the characters. Plain text without
 * entities comes back as it is.
 */
export function richTextToPlain(text) {
  const source = String(text || '');
  if (!isRichText(source) && !source.includes('&')) return source;
  const spaced = source.replace(BLOCK_END, '$& ');
  // An inert document: nothing in it runs or loads.
  const plain = typeof DOMParser !== 'undefined'
    ? new DOMParser().parseFromString(spaced, 'text/html').body.textContent || ''
    : spaced
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
  return plain.replace(/\s+/g, ' ').trim();
}
