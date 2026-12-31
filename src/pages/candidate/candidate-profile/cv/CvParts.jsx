import { Fragment, useState } from 'react';
import { formatMoney } from 'utils/currencyService';
import { srPlural, toNumber } from '../edit/data';
import s from './cv.module.scss';

// The CV's parts, shared by My CV, the CV editor and the company's CV drawer
// (2026-12-15 CandCV5 / CandCVLocked5 design). The sections are in CvSections.

export const cx = (...names) => names.filter(Boolean).join(' ');

/** A web address only: anything else (a "javascript:" one) never becomes a link. */
export const webUrl = (url) => (/^https?:\/\/\S+$/i.test(String(url || '').trim()) ? String(url).trim() : null);

// "linkedin.com/in/x" as it's typed: a link to https://…, shown without the scheme and "www.".
const asLink = (value) => {
  const v = String(value || '').trim();
  if (!v) return null;
  return webUrl(v) || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v) ? `https://${v}` : null);
};
export const bare = (value) =>
  String(value || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');

// ---------- Icons (the design's, on a 24 grid) ----------
const Svg = ({ size = 15, stroke = 'currentColor', width = 1.9, children }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={stroke}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

export const Glyph = {
  pin: () => (
    <Svg stroke="#8693a0">
      <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
      <circle cx="12" cy="11" r="2.2" />
    </Svg>
  ),
  mail: () => (
    <Svg>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M4 7l8 6 8-6" />
    </Svg>
  ),
  phone: () => (
    <Svg>
      <path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </Svg>
  ),
  linkedin: () => (
    <Svg>
      <rect x="3" y="3" width="18" height="18" rx="3.5" />
      <path d="M8 10.5V16M8 7.6v.01M11.5 16v-3.2a2.2 2.2 0 0 1 4.4 0V16M11.5 10.5V16" />
    </Svg>
  ),
  github: () => (
    <Svg>
      <path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.6 2.8 5.6 3.1 5.6 3.1a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.2 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    </Svg>
  ),
  link: () => (
    <Svg>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
    </Svg>
  ),
  lock: ({ stroke = 'currentColor', size = 13, width = 2.2 }) => (
    <Svg size={size} stroke={stroke} width={width}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Svg>
  ),
  // The gold lock on a hidden employer or site.
  lockHidden: () => (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24">
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#E6A93C" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="4.5" y="10" width="15" height="11.5" rx="3" fill="rgba(240,174,46,0.22)" stroke="#E6A93C" strokeWidth="2.2" />
      <path d="M12 14v3.2" stroke="#E6A93C" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  cap: () => (
    <Svg size={18} width={1.8}>
      <path d="M2.5 9 12 4.5 21.5 9 12 13.5z" />
      <path d="M6.5 11v5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-5" />
      <path d="M21.5 9v5" />
    </Svg>
  ),
  medal: () => (
    <Svg>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M9 13.8 7.5 21l4.5-2.3 4.5 2.3-1.5-7.2" />
      <path d="M12 6.8l.8 1.5 1.6.2-1.2 1.1.3 1.6-1.5-.8-1.5.8.3-1.6-1.2-1.1 1.6-.2z" />
    </Svg>
  ),
  // A course.
  book: () => (
    <Svg>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
      <path d="M8 7.5h8M8 11h6" />
    </Svg>
  ),
  // An award.
  trophy: () => (
    <Svg>
      <path d="M7 4h10v4.5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11" />
      <path d="M12 13.5V17M8.5 21h7M9.5 17h5v4h-5z" />
    </Svg>
  ),
  // A publication's publisher.
  doc: () => (
    <Svg>
      <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </Svg>
  ),
  // A website's address.
  globe: () => (
    <Svg>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </Svg>
  ),
  // A publication's co-authors.
  people: () => (
    <Svg>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 13.9c1.9.6 3 2.4 3 5.1" />
    </Svg>
  ),
  // Two arrows: the salary swaps between net and gross.
  swap: () => (
    <Svg size={12} width={2.1}>
      <path d="M7 7h12l-3.5-3.5" />
      <path d="M17 17H5l3.5 3.5" />
    </Svg>
  ),
  external: () => (
    <Svg size={12} width={2.2}>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </Svg>
  ),
};

/** A link that opens in a new tab, or just the text when there's no web address. */
export const OutLink = ({ href, className, children }) =>
  href ? (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  );

/** The striped "Company hidden" chip: what a company sees before the unlock. */
export const HiddenChip = ({ children, title }) => (
  <span className={s.hidden} title={title}>
    <Glyph.lockHidden />
    <span>{children}</span>
  </span>
);

// ---------- The sheet ----------

// How wide the design's CV is: every size in cv.module.scss is for this width.
const DESIGN_WIDTH = 976;

/**
 * The CV's column. `fit` is how wide it is where it shows: the whole design shrinks to it in
 * proportion (788 on My CV and in the drawer). `card` gives it the paper around it (My CV, the
 * saved view, the drawer); `pad` only the paper's room (the editor's preview, in its own frame).
 * `scale` makes all of it that much smaller, the text too: the editor's preview is My CV at 0.9.
 * `labelSize` and `valueSize`: the preferences' labels (WORK MODE …) and values (Hybrid …) in
 * screen px, not shrunk with the rest. `contactSize` and `contactHeight`: the contacts' text and
 * height in screen px, the same way. The rest of the text is at the old CV's sizes, in screen px
 * too (cv.module.scss); `compact` takes the old editor's, a little smaller (Summary 14.4px, not
 * 15.2px), for the CV on the candidates' landing page.
 */
export const CvSheet = ({
  fit = DESIGN_WIDTH,
  scale = 1,
  labelSize = 10,
  valueSize = 15,
  contactSize = 13.76,
  contactHeight = 37,
  compact = false,
  card = false,
  pad = false,
  className,
  style,
  children,
  ...rest
}) => (
  <div
    className={cx(s.sheet, card && s.card, pad && s.pad, compact && s.compact, className)}
    // The zoom shrinks these too, so they are set that much bigger.
    style={{
      '--cv-zoom': (fit / DESIGN_WIDTH) * scale,
      ...(scale !== 1 && { '--cv-scale': scale }),
      '--cv-label': `${((labelSize * DESIGN_WIDTH) / fit).toFixed(2)}px`,
      '--cv-value': `${((valueSize * DESIGN_WIDTH) / fit).toFixed(2)}px`,
      '--cv-contact': `${((contactSize * DESIGN_WIDTH) / fit).toFixed(2)}px`,
      '--cv-contact-h': `${((contactHeight * DESIGN_WIDTH) / fit).toFixed(2)}px`,
      ...(compact && { '--cv-compact': 1 }),
      ...style,
    }}
    {...rest}
  >
    {children}
  </div>
);

/** The dark note on top of the anonymous view. */
export const CvBanner = ({ children }) => (
  <div className={s.banner}>
    <span className={s.bannerIcon} aria-hidden="true">
      <Glyph.lock stroke="#F0AE2E" size={15} width={2.1} />
    </span>
    <span>{children}</span>
  </div>
);

const yearsText = (years) => {
  const n = Number(years);
  return Number.isFinite(n) && n > 0 ? `${n} ${n === 1 ? 'year' : 'years'}` : '';
};

/**
 * The contacts, as the design groups them: how to reach the candidate (email, phone), then
 * where to read about them (LinkedIn, their links). Only what was given. LinkedIn reads just
 * "LinkedIn", as GitHub and Portfolio do, so the contacts fit in one row; the address is the
 * link and its tooltip.
 */
export function contactGroups({ email, phone, linkedin, links = [] }) {
  const reach = [];
  if (email) reach.push({ key: 'email', icon: 'mail', text: email, href: `mailto:${email}` });
  if (phone) reach.push({ key: 'phone', icon: 'phone', text: phone, href: `tel:${String(phone).replace(/[^\d+]/g, '')}` });
  const read = [];
  if (linkedin) {
    const href = asLink(linkedin);
    // Not a web address: the text as it was typed, since there is no link to open.
    read.push({ key: 'linkedin', icon: 'linkedin', text: href ? 'LinkedIn' : bare(linkedin), title: bare(linkedin), href, external: true });
  }
  links
    .filter((lk) => lk && (lk.url || lk.label))
    .forEach((lk, i) => {
      read.push({
        key: lk.id || `link-${i}`,
        icon: /github\.com/i.test(lk.url || '') ? 'github' : 'link',
        text: lk.label || bare(lk.url),
        title: bare(lk.url) || lk.label,
        href: asLink(lk.url),
        external: true,
      });
    });
  return [reach, read].filter((group) => group.length);
}

const Contact = ({ item }) => {
  const IconOf = Glyph[item.icon];
  const inner = (
    <>
      <IconOf />
      <span>{item.text}</span>
    </>
  );
  const title = item.title || item.text;
  const className = cx(s.contact, item.key === 'phone' && s.contactWhole);
  if (!item.href) return <span className={className} title={title}>{inner}</span>;
  return item.external ? (
    <a className={className} href={item.href} target="_blank" rel="noopener noreferrer nofollow" title={title}>
      {inner}
    </a>
  ) : (
    <a className={className} href={item.href} title={title}>
      {inner}
    </a>
  );
};

/**
 * Photo, name, role and years, location; the contacts under a line.
 * Anonymous (a company before the unlock): a locked silhouette, the role as the title,
 * the unlock pill, and no name or contacts.
 * A long email ends in "…", the whole of it in its tooltip, so that the contacts stay in one row.
 */
export function CvHeader({ anonymous = false, photo, initials, name, role, years, location, contacts = [], lockText }) {
  const yearsPill = yearsText(years) && <span className={s.years}>{yearsText(years)}</span>;

  let avatar;
  if (anonymous) {
    avatar = (
      <span className={cx(s.avatar, s.avatarLocked)} aria-hidden="true">
        <span className={s.silhouette}>
          <svg width="72" height="72" viewBox="0 0 24 24">
            <circle cx="12" cy="9" r="4.4" fill="#F7F9FB" fillOpacity="0.92" />
            <path d="M3 24.5c0-5.2 4-9 9-9s9 3.8 9 9z" fill="#F7F9FB" fillOpacity="0.92" />
          </svg>
        </span>
        <span className={s.avatarLock}>
          <svg width="17" height="17" viewBox="0 0 24 24">
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#0b1a2c" strokeWidth="2.8" strokeLinecap="round" />
            <rect x="4.5" y="10" width="15" height="11.5" rx="3" fill="#0b1a2c" />
            <circle cx="12" cy="15.6" r="1.7" fill="#F6C35A" />
          </svg>
        </span>
      </span>
    );
  } else if (photo) {
    avatar = (
      <span className={cx(s.avatar, s.avatarPhoto)}>
        <img src={photo} alt="" />
      </span>
    );
  } else {
    avatar = (
      <span className={cx(s.avatar, s.avatarInitials)} aria-hidden="true">
        {initials}
      </span>
    );
  }

  return (
    <header className={s.header}>
      <div className={s.who}>
        {avatar}
        <div className={s.whoText}>
          {anonymous ? (
            <h2 className={cx(s.name, s.nameRole)}>
              {role || 'Candidate'}
              {yearsPill}
            </h2>
          ) : (
            <>
              <h2 className={s.name}>{name || 'No name'}</h2>
              {(role || yearsPill) && (
                <span className={s.role}>
                  {role}
                  {yearsPill}
                </span>
              )}
            </>
          )}
          {location && (
            <span className={s.loc}>
              <Glyph.pin />
              {location}
            </span>
          )}
          {anonymous && lockText && (
            <span className={s.lockPill}>
              <Glyph.lock stroke="#9A6410" />
              <span>{lockText}</span>
            </span>
          )}
        </div>
      </div>
      {!anonymous && contacts.length > 0 && (
        <div className={s.contacts}>
          {contacts.map((group) => (
            <div className={s.contactGroup} key={group[0].key}>
              {group.map((item) => (
                <Contact key={item.key} item={item} />
              ))}
            </div>
          ))}
        </div>
      )}
    </header>
  );
}

/** "Name & contact unlock for 1 credit". */
export const unlockText = (cost = 1) => `Name & contact unlock for ${cost} ${cost === 1 ? 'credit' : 'credits'}`;

// ---------- Work preferences ----------

/**
 * The candidate's work preferences (the CV editor's) as the strip's cells. The salary shows
 * the net amount ("€3,800 net / month", as companies see it); with a gross one too, a click swaps the two.
 */
export function prefsFromData(d = {}) {
  const period = d.salaryPeriod === 'year' ? 'year' : 'month';
  const amount = (v) => formatMoney(toNumber(v), d.salaryCurrency);
  const salaries = [
    d.salaryNet && { value: amount(d.salaryNet), unit: `net / ${period}`, basis: 'net' },
    d.salaryGross && { value: amount(d.salaryGross), unit: `gross / ${period}`, basis: 'gross' },
  ].filter(Boolean);
  const n = String(d.noticeNum ?? '').trim() === '' ? NaN : parseInt(d.noticeNum, 10);
  let notice = '';
  if (n === 0) notice = 'Immediately';
  else if (n > 0) notice = `${n} ${srPlural(n, d.noticeUnit || '')}`;
  return [
    d.mode && { label: 'Work mode', value: d.mode },
    d.type && { label: 'Type', value: d.type },
    salaries.length > 0 && { label: 'Salary minimum', options: salaries, gold: true },
    notice && { label: 'Availability', value: notice },
  ].filter(Boolean);
}

const PrefValue = ({ value, unit }) => (
  <span className={s.prefValue}>
    <span>{value}</span>
    {unit && <span className={s.prefUnit}>{unit}</span>}
  </span>
);

/** The salary: one amount at a time; with net and gross both given, a click shows the other. */
const SalaryCell = ({ item }) => {
  const [shown, setShown] = useState(0);
  const options = item.options || [];
  const current = options[shown] || options[0];
  if (options.length < 2) {
    return (
      <div className={cx(s.pref, s.prefGold)}>
        <span className={s.prefLabel}>{item.label}</span>
        <PrefValue value={current?.value} unit={current?.unit} />
      </div>
    );
  }
  const next = options[(shown + 1) % options.length];
  const amount = (option) => (
    <span className={s.prefValue}>
      <span>{option.value}</span>
      <span className={s.prefUnit}>
        {option.unit}
        <Glyph.swap />
      </span>
    </span>
  );
  return (
    <button
      type="button"
      className={cx(s.pref, s.prefGold, s.prefSwap)}
      onClick={() => setShown((i) => (i + 1) % options.length)}
      title={`Show ${next.basis}`}
    >
      <span className={s.prefLabel}>{item.label}</span>
      {amount(current)}
      <span className={s.prefSizer} aria-hidden="true">
        {amount(next)}
      </span>
    </button>
  );
};

/**
 * Work mode, type, salary (gold), availability: one strip, two by two on a narrow CV.
 * Items are `{ label, value, unit, gold }`. The candidate's own CV gives the salary as
 * `{ label, options: [{ value, unit, basis }], gold }` instead: with net and gross both, a click
 * swaps them. The company's drawer gives one amount, in its Salary view, never clickable.
 */
export const CvPrefs = ({ items = [] }) =>
  items.length > 0 && (
    <div className={s.prefs}>
      {items.map((item) =>
        item.options ? (
          <SalaryCell key={item.label} item={item} />
        ) : (
          <div key={item.label} className={cx(s.pref, item.gold && s.prefGold)}>
            <span className={s.prefLabel}>{item.label}</span>
            <PrefValue value={item.value} unit={item.unit} />
          </div>
        ),
      )}
    </div>
  );

// ---------- Sections ----------

/**
 * A section: its name in capitals with a line after it, then what's in it. `gap` is the room
 * between the two: loose 20, mid 18, (none) 16, tight 14, rows 6.
 */
export const CvSection = ({ title, gap, children }) => (
  <section
    className={cx(
      s.section,
      gap === 'loose' && s.sectionLoose,
      gap === 'mid' && s.sectionMid,
      gap === 'tight' && s.sectionTight,
      gap === 'rows' && s.sectionRows,
    )}
  >
    {title && <h3 className={s.sectionTitle}>{title}</h3>}
    {children}
  </section>
);

/** "Org · Level · 2024": the parts given, a grey dot between. */
export const Dotted = ({ parts, className }) => {
  const list = parts.filter(Boolean);
  if (!list.length) return null;
  return (
    <span className={className}>
      {list.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span className={s.sep} aria-hidden="true">
              ·
            </span>
          )}
          {part}
        </Fragment>
      ))}
    </span>
  );
};
