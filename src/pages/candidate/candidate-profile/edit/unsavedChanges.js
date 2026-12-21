import { schemaOf } from './data';

/**
 * What the leave dialog lists (2026-12-21 CandUnsavedChanges2 design): the editor's CV against the
 * one last loaded or saved, one row per part that differs: { key, icon | iconName, title, detail,
 * sub }: Experience · "Senior Full-Stack Engineer" · "1 entry edited", Skills · "Kubernetes,
 * GraphQL" · "+2", Summary · its first words · "Edited". An empty list = the CV is as saved.
 */

// The Basics fields Save sends (saveCv), by the name the form gives them; the photo goes up at
// once, years and email can't be edited.
const BASICS_LABELS = {
  name: 'Full name',
  role: 'Position',
  location: 'City',
  country: 'Country',
  phoneCode: 'Phone',
  phone: 'Phone',
  linkedin: 'LinkedIn',
  photoHidden: 'Photo',
  links: 'Other links',
};
const PREFS_LABELS = {
  mode: 'Work mode',
  type: 'Type',
  salaryCurrency: 'Salary minimum',
  salaryNet: 'Salary minimum',
  salaryGross: 'Salary minimum',
  salaryPeriod: 'Salary minimum',
  salariesPerYear: 'Salary minimum',
  noticeNum: 'Availability',
  noticeUnit: 'Availability',
  travelReady: 'Business travel',
  relocationReady: 'Relocation',
};

// Key order and missing vs undefined don't make two values differ.
const normalize = (v) => {
  if (Array.isArray(v)) return v.map(normalize);
  if (v && typeof v === 'object') {
    return Object.keys(v)
      .sort()
      .reduce((o, k) => {
        if (v[k] !== undefined) o[k] = normalize(v[k]);
        return o;
      }, {});
  }
  return v;
};
const same = (a, b) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const plainText = (html) =>
  (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The names of the fields that differ, once each ("Phone" for the code and the number). */
const changedLabels = (before, after, labels) => [
  ...new Set(
    Object.keys(labels)
      .filter((k) => !same(before?.[k], after?.[k]))
      .map((k) => labels[k]),
  ),
];
const fieldsDetail = (names) => `${plural(names.length, 'field', 'fields')} changed`;

/** Of the ids on both lists, those that moved: all but the longest run that kept its order. */
const movedIds = (oldIds, newIds) => {
  const oldSet = new Set(oldIds);
  const common = newIds.filter((id) => oldSet.has(id));
  const pos = common.map((id) => oldIds.indexOf(id));
  const len = pos.map(() => 1);
  const prev = pos.map(() => -1);
  pos.forEach((p, i) => {
    for (let j = 0; j < i; j += 1) {
      if (pos[j] < p && len[j] + 1 > len[i]) {
        len[i] = len[j] + 1;
        prev[i] = j;
      }
    }
  });
  const kept = new Set();
  for (let i = len.indexOf(Math.max(0, ...len)); i >= 0; i = prev[i]) kept.add(i);
  return common.filter((_, i) => !kept.has(i));
};

const entryName = (sec, entry) => {
  const schema = schemaOf(sec);
  return plainText(schema.summary(entry).title || schema.noun || '');
};
// What a section holds, for one that's new or deleted: its entries' names or its first words.
const contentOf = (sec) => (sec.kind === 'text' ? plainText(sec.text) : (sec.entries || []).map((e) => entryName(sec, e)).join(', '));

/**
 * Jobs, schools… name what they hold: "1 entry edited", "2 entries added, 1 deleted". Skills and
 * languages count only: "+2", "+2 −1, 1 edited". `sub`: the names of the entries changed.
 */
const entriesChange = (before, after) => {
  const oldEntries = before.entries || [];
  const newEntries = after.entries || [];
  const oldById = new Map(oldEntries.map((e) => [e.id, e]));
  const nowIds = new Set(newEntries.map((e) => e.id));
  const added = newEntries.filter((e) => !oldById.has(e.id));
  const edited = newEntries.filter((e) => oldById.has(e.id) && !same(e, oldById.get(e.id)));
  const removed = oldEntries.filter((e) => !nowIds.has(e.id));
  const moved = new Set(movedIds(oldEntries.map((e) => e.id), newEntries.map((e) => e.id)));

  const parts = [];
  if (after.kind === 'list') {
    [
      [added, 'added'],
      [edited, 'edited'],
      [removed, 'deleted'],
    ]
      .filter(([list]) => list.length)
      .forEach(([list, what], i) => parts.push(i === 0 ? `${plural(list.length, 'entry', 'entries')} ${what}` : `${list.length} ${what}`));
  } else {
    const signs = [added.length && `+${added.length}`, removed.length && `−${removed.length}`].filter(Boolean).join(' ');
    if (signs) parts.push(signs);
    if (edited.length) parts.push(`${edited.length} edited`);
  }
  if (moved.size) parts.push('reordered');

  const changed = [...added, ...edited].map((e) => entryName(after, e));
  const gone = removed.map((e) => entryName(before, e));
  const shifted = newEntries.filter((e) => moved.has(e.id)).map((e) => entryName(after, e));
  return { parts, names: [...changed, ...gone].length ? [...changed, ...gone] : shifted };
};

const sectionChange = (before, after) => {
  if (same(before, after)) return null;
  const parts = [];
  let names = [];
  let sub = '';
  if (before.title !== after.title) parts.push('renamed');
  if (!!before.hidden !== !!after.hidden) parts.push(after.hidden ? 'hidden' : 'shown again');

  if (before.kind !== after.kind) {
    parts.push('type changed');
    sub = contentOf(after);
  } else if (after.kind === 'text') {
    if (!same(before.text, after.text)) {
      const was = plainText(before.text);
      const now = plainText(after.text);
      parts.push(!was && now ? 'written' : was && !now ? 'cleared' : 'edited');
      sub = now || was;
    }
  } else if (after.kind === 'prefs') {
    names = changedLabels(before.data, after.data, PREFS_LABELS);
    if (names.length) parts.push(fieldsDetail(names));
  } else {
    const change = entriesChange(before, after);
    parts.push(...change.parts);
    names = change.names;
  }

  // Anything else (a custom section's icon, say).
  if (!parts.length) parts.push('edited');
  if (!sub && names.length) sub = names.join(', ');
  if (!sub && before.title !== after.title) sub = `Was “${before.title}”`;
  return { detail: capitalize(parts.join(', ')), sub };
};

export function describeChanges(saved, current) {
  const rows = [];

  const basics = changedLabels(saved.basics, current.basics, BASICS_LABELS);
  if (basics.length) {
    rows.push({ key: 'basics', icon: 'basics', title: 'Basics', detail: capitalize(fieldsDetail(basics)), sub: basics.join(', ') });
  }

  const savedById = new Map(saved.sections.map((s) => [s.id, s]));
  const currentIds = new Set(current.sections.map((s) => s.id));
  const titleOf = (sec) => sec.title || 'Untitled section';
  current.sections.forEach((sec) => {
    const before = savedById.get(sec.id);
    const change = before ? sectionChange(before, sec) : { detail: 'New section', sub: contentOf(sec) };
    if (change) rows.push({ key: sec.id, icon: sec.icon, title: titleOf(sec), ...change });
  });
  saved.sections
    .filter((sec) => !currentIds.has(sec.id))
    .forEach((sec) => rows.push({ key: sec.id, icon: sec.icon, title: titleOf(sec), detail: 'Deleted', sub: contentOf(sec) }));

  // Sections added or deleted don't count: only the ones on both, that moved.
  const moved = movedIds(
    saved.sections.map((s) => s.id),
    current.sections.map((s) => s.id),
  );
  if (moved.length) {
    rows.push({
      key: 'order',
      iconName: 'reorder',
      title: 'Section order',
      detail: 'Changed',
      sub: moved.map((id) => titleOf(current.sections.find((s) => s.id === id))).join(', '),
    });
  }
  return rows;
}
