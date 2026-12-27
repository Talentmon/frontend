/**
 * How skills, positions and words are found on a CV. Used by the company lists
 * filtered in the browser (Bookmarked, Purchased) and by the candidate's CV
 * editor (skills suggested from a job's description). Keep in step with the
 * backend's candidate-search.service.ts, which does the same for Search.
 *
 * - A skill counts in the Skills section, among a job's "Skills / tools", or in a
 *   job's description — unless the candidate turned it down for that job
 *   ("Not a skill here" → the job's dismissedSkills). A category counts the same
 *   way for any skill in it. Catalog aliases count too ("Postgres" is PostgreSQL).
 *   Until the catalog has loaded (utils/catalog) a skill is only the text as typed.
 * - Words match whole: "Java" doesn't match "JavaScript", "C" doesn't match "C++".
 * - In running text (descriptions, summary) a catalog name marked as an everyday
 *   word (everydayForms) must be written with its capital, so "more-or-less" isn't Less
 *   and "react quickly" isn't React. 1–2 letter names (AI, QA, Go, JS) match as written.
 */
import { getCatalog } from 'utils/catalog';

const lower = (value) => String(value || '').trim().toLowerCase();

// The catalog's skills by every name they go by, worked out once per loaded catalog.
let index = { of: null, byForm: new Map(), finder: null };
const skillIndex = () => {
  const { skills } = getCatalog();
  if (index.of !== skills) {
    const byForm = new Map();
    skills.forEach((skill) => (skill.aliases || []).forEach((alias) => byForm.set(lower(alias), skill)));
    skills.forEach((skill) => byForm.set(lower(skill.name), skill)); // a name goes before another's alias
    index = { of: skills, byForm, finder: null };
  }
  return index;
};
const catalogSkill = (name) => skillIndex().byForm.get(lower(name));
const formsOf = (skill) => [skill.name, ...(skill.aliases || [])];

/** The catalog spelling of a skill name or alias ("postgres" → "PostgreSQL"), or null. */
export const catalogSkillName = (name) => catalogSkill(name)?.name ?? null;

const hasCase = (ch) =>
  ch.toLowerCase() !== ch.toUpperCase() && ch.toLowerCase().length === 1 && ch.toUpperCase().length === 1;
const escapeRegex = (ch) => ch.replace(/[\\^$.|?*+()[\]{}]/g, '\\$&');

/** `name` as a regex body; letterCase 'any' | 'capital' (first letter as written) | 'exact'. */
function namePattern(name, letterCase) {
  return String(name)
    .trim()
    .split(/\s+/)
    .map((word, w) =>
      [...word]
        .map((ch, i) => {
          if (letterCase === 'exact' || !hasCase(ch) || (letterCase === 'capital' && w === 0 && i === 0)) return escapeRegex(ch);
          return `[${ch.toLowerCase()}${ch.toUpperCase()}]`;
        })
        .join('')
    )
    .join('(?:[\\s-]|&nbsp;)+');
}

// Group 1 / group 2 are the characters around the word (or nothing at the ends).
const anyWord = (bodies, flags = 'u') =>
  new RegExp(`(^|[^\\p{L}\\p{N}_])(?:${bodies.join('|')})($|[^\\p{L}\\p{N}_+#])`, flags);

/** How one spelling is read in running text (see the note at the top). */
function proseForm(form, everydayForms = []) {
  const text = String(form).trim();
  if (text.length <= 2) return namePattern(text, 'exact');
  return namePattern(text, everydayForms.includes(lower(text)) ? 'capital' : 'any');
}

/** A skill as matching reads it: catalog name + aliases, or the text as typed. */
function skillForms(name) {
  const entry = catalogSkill(name);
  if (entry) return { key: lower(entry.name), name: entry.name, forms: formsOf(entry), everydayForms: entry.everydayForms };
  const text = String(name || '').trim();
  return { key: lower(text), name: text, forms: [text] };
}

const proseBodies = (skill) => skill.forms.map((form) => proseForm(form, skill.everydayForms));

const plainText = (html) => String(html || '').replace(/<[^>]*>/g, ' ');

const dismissedIn = (job) => new Set((job?.dismissedSkills || []).map(lower));

/**
 * (candidate) => true when any of `names` is in their Skills, a job's skills, or a
 * job's description. A job's own skills are read first; its description only
 * matters for skills the job doesn't list and the candidate didn't turn down there.
 */
export function makeSkillMatcher(names) {
  const skills = (names || []).filter((name) => String(name || '').trim()).map(skillForms);
  if (!skills.length) return () => false;
  const forms = new Set(skills.flatMap((s) => s.forms.map(lower)));
  const anyOf = anyWord(skills.flatMap(proseBodies));
  const each = skills.map((s) => ({ key: s.key, re: anyWord(proseBodies(s)) }));
  return (candidate) => {
    if (candidate?.skills?.some((skill) => forms.has(lower(skill)))) return true;
    return (candidate?.experiences || []).some((job) => {
      if (job?.tags?.some((tag) => forms.has(lower(tag)))) return true;
      const text = plainText(job?.description);
      if (!anyOf.test(text)) return false;
      const dismissed = dismissedIn(job);
      return each.some(({ key, re }) => !dismissed.has(key) && re.test(text));
    });
  };
}

/**
 * The list's search box: whole words in the headline and the jobs' positions; in
 * the skills (Skills section and the jobs', aliases too); in the jobs' descriptions
 * (unless turned down there) and the summary. Names, cities, notes and the like
 * stay "any part" matches in the page itself.
 */
export function makeTextMatcher(term) {
  const text = String(term || '').trim();
  if (!text) return () => false;
  const skill = skillForms(text);
  const label = anyWord([namePattern(text, 'any')]);
  const skillLabel = anyWord(skill.forms.map((form) => namePattern(form, 'any')));
  const prose = anyWord(proseBodies(skill));
  return (candidate) =>
    label.test(candidate?.position || '') ||
    (candidate?.skills || []).some((name) => skillLabel.test(name)) ||
    prose.test(plainText(candidate?.description)) ||
    (candidate?.experiences || []).some(
      (job) =>
        label.test(job?.role || '') ||
        (job?.tags || []).some((tag) => skillLabel.test(tag)) ||
        (!dismissedIn(job).has(skill.key) && prose.test(plainText(job?.description)))
    );
}

/** Every skill name in the Skills section and the jobs' skills (as typed). */
export const allSkillNames = (candidate) => [
  ...(candidate?.skills || []),
  ...(candidate?.experiences || []).flatMap((job) => job?.tags || [])
];

// ---- Suggestions for the CV editor ----

// Spaces, hyphens and &nbsp; between words count as one space when telling which skill matched.
const normalizeForm = (text) => lower(text).replace(/(?:[\s-]|&nbsp;)+/g, ' ');

// Every catalog spelling in one regex, longest first, so "React Native" wins over React.
const getCatalogFinder = () => {
  const now = skillIndex();
  if (!now.finder && now.of.length) {
    const forms = now.of.flatMap((skill) => formsOf(skill).map((form) => ({ form, name: skill.name, everydayForms: skill.everydayForms })))
      .sort((a, b) => b.form.length - a.form.length);
    now.finder = {
      re: anyWord(forms.map(({ form, everydayForms }) => proseForm(form, everydayForms)), 'gu'),
      nameOf: new Map(forms.map(({ form, name }) => [normalizeForm(form), name]))
    };
  }
  return now.finder;
};

/**
 * Catalog skills named in `html`, by their catalog spelling, in the order they
 * first appear. A name inside a longer one doesn't count there ("React Native"
 * doesn't also give React, "Google Analytics" doesn't also give Analytics).
 */
export function skillsInText(html) {
  const text = plainText(html);
  const finder = text.trim() && getCatalogFinder();
  if (!finder) return [];
  const { re, nameOf } = finder;
  const found = [];
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text))) {
    const start = m.index + m[1].length;
    const end = m.index + m[0].length - m[2].length;
    const name = nameOf.get(normalizeForm(text.slice(start, end)));
    if (name && !found.includes(name)) found.push(name);
    re.lastIndex = end; // the character after the word can start the next match
  }
  return found;
}

/**
 * What to suggest for a job: skills in its description that aren't among its own
 * skills yet (aliases count: a "Postgres" tag covers PostgreSQL), split into the
 * ones still to decide on and the ones the candidate turned down.
 */
export function skillSuggestions({ description, tags = [], dismissed = [] }) {
  const have = new Set(tags.map((tag) => lower(catalogSkillName(tag) ?? tag)));
  const no = new Set(dismissed.map(lower));
  const found = skillsInText(description).filter((name) => !have.has(lower(name)));
  return {
    suggested: found.filter((name) => !no.has(lower(name))),
    dismissed: found.filter((name) => no.has(lower(name)))
  };
}
