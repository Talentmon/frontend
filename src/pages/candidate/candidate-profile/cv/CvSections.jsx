import { Fragment } from 'react';
import Icon from 'components/AppIcon';
import { LEVELS, LEVEL_NOTES } from 'utils/languages';
import { isRichText } from 'utils/richText';
import { interestColor } from '../edit/data';
import { CvPrefs, CvSection, Dotted, Glyph, HiddenChip, OutLink, bare, cx, prefsFromData, webUrl } from './CvParts';
import s from './cv.module.scss';

// The CV's sections in the order the candidate gave them (sectionsFromBackend), every kind the
// CV editor has. `anonymous` is what a company sees before the unlock: nothing on it points at
// the candidate, so employers and personal sites are hidden chips, and no link, credential ID,
// DOI or co-author shows. The sections from Projects on follow the 2026-12-16 CandCV6 design.
// The PDF a company downloads draws the same CV by itself: what changes here changes in pdf/CvPdf.jsx too.

const shown = (entries) => (entries || []).filter((e) => e.visible !== false);
// Rich text with any words in it (an emptied editor leaves "<p><br></p>").
const hasText = (html) => /\S/.test(String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' '));
// "03/2022 – Present", as the CV editor holds the dates.
const range = (start, end) => [start, end].filter(Boolean).join(' – ');

/** The candidate's text: rich (the CV editor's, sanitized by the backend on save) or plain. */
export const RichText = ({ html, className }) =>
  isRichText(html) ? (
    <div className={cx(className, s.rich)} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <p className={cx(className, s.plain)}>{html}</p>
  );

/** A text section's body (the Summary): the CV's larger reading text. */
export const CvText = ({ html }) => <RichText html={html} className={s.text} />;

const Tags = ({ tags }) =>
  tags?.length > 0 && (
    <div className={s.tags}>
      {tags.map((tag) => (
        <span key={tag} className={s.tag}>
          {tag}
        </span>
      ))}
    </div>
  );

/** "ID AWS-DVA-58213 ↗" (or "Credential ↗" with no ID) at the end of a row. */
const IdLink = ({ id, url, label }) => {
  const href = webUrl(url);
  if (!id && !href) return null;
  return (
    <OutLink href={href} className={s.idLink}>
      {id ? `ID ${id}` : label}
      {href && <Glyph.external />}
    </OutLink>
  );
};

/** A pill after an entry's title: its type in grey ("Article"), "Featured" in gold. */
const Pill = ({ gold, children }) => <span className={cx(s.pill, gold && s.pillGold)}>{children}</span>;

// A job, a project, an organization, a publication, a website, a custom entry. `pills` go
// after the title, before "Current".
const Entry = ({ dot, now, title, pills, when, sub, className, children }) => (
  <article className={cx(s.entry, className)}>
    {dot && <span aria-hidden="true" className={cx(s.dot, now && s.dotNow)} />}
    <div className={s.entryHead}>
      <div className={s.entryMain}>
        <h4 className={s.entryTitle}>
          {title}
          {pills}
          {now && <span className={s.now}>Current</span>}
        </h4>
        {sub}
      </div>
      {when && <span className={s.date}>{when}</span>}
    </div>
    {children}
  </article>
);

const Sub = ({ parts }) => <Dotted parts={parts} className={s.entrySub} />;

/** A part of an entry's sub-line with a small grey icon before it (a publisher, a place). */
const WithIcon = ({ icon, children }) => (
  <span className={s.subPart}>
    {icon}
    {children}
  </span>
);

// A certificate, a course, an award: a gold icon, the name and what's known about it.
// `iconTop`: the icon stays by the first line when there are more (courses, awards).
const Row = ({ icon, iconTop, name, meta, end, children }) => (
  <li className={cx(s.row, iconTop && s.rowTop)}>
    <span className={s.goldIcon} aria-hidden="true">
      {icon}
    </span>
    <div className={s.rowBody}>
      <div className={s.rowLine}>
        <span className={s.rowName}>{name}</span>
        <Dotted parts={meta} className={s.meta} />
      </div>
      {children}
    </div>
    {end}
  </li>
);

// How many of the six bars a level fills (A1 … C2; Native fills them all).
const levelBars = (level) => {
  if (level === 'Native') return 6;
  const i = LEVELS.indexOf(level);
  return i >= 0 ? i + 1 : 0;
};

/** What one section shows, or null when there's nothing in it to show. */
function sectionBody(sec, anonymous) {
  if (sec.kind === 'text') {
    return hasText(sec.text) ? <CvText html={sec.text} /> : null;
  }

  const entries = shown(sec.entries);
  if (!entries.length) return null;

  if (sec.kind === 'skill') {
    return <Tags tags={entries.map((e) => e.name || e.title).filter(Boolean)} />;
  }

  if (sec.kind === 'lang') {
    return (
      <ul className={s.tiles}>
        {entries.map((e) => {
          const bars = levelBars(e.level);
          const note = e.note || LEVEL_NOTES[e.level] || '';
          return (
            <li className={s.lang} key={e.id || e.name}>
              <div className={s.langTop}>
                <span className={s.langName}>{e.name}</span>
                {e.level === 'Native' ? (
                  <span className={s.langLevel}>Native</span>
                ) : (
                  e.level && (
                    <span className={s.langLevel}>
                      <strong>{e.level}</strong>
                      {note && ` · ${note}`}
                    </span>
                  )
                )}
              </div>
              {bars > 0 && (
                <span className={s.bars} aria-hidden="true">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <span key={n} className={cx(s.bar, n <= bars && s.barOn)} />
                  ))}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  switch (sec.schema) {
    case 'experience':
      return (
        <div className={s.timeline}>
          {entries.map((e) => (
            <Entry
              key={e.id}
              dot
              now={e.end === 'Present'}
              title={e.role}
              when={range(e.start, e.end)}
              sub={
                <Sub
                  parts={[
                    anonymous ? (
                      <HiddenChip title="Unlock to see the company">Company hidden</HiddenChip>
                    ) : (
                      e.company && <span className={s.company}>{e.company}</span>
                    ),
                    e.location,
                  ]}
                />
              }
            >
              {hasText(e.desc) && <RichText html={e.desc} className={s.desc} />}
              <Tags tags={e.tags} />
            </Entry>
          ))}
        </div>
      );

    case 'education':
      return (
        <div className={s.eduList}>
          {entries.map((e) => (
            <div className={s.edu} key={e.id}>
              <span className={s.eduIcon} aria-hidden="true">
                <Glyph.cap />
              </span>
              <div className={s.eduBody}>
                <div className={s.eduTop}>
                  <h4 className={s.eduName}>{e.degree}</h4>
                  {range(e.start, e.end) && <span className={s.eduDate}>{range(e.start, e.end)}</span>}
                </div>
                <Dotted parts={[e.school, e.location]} className={s.eduSchool} />
                {hasText(e.desc) && <RichText html={e.desc} className={s.eduDesc} />}
              </div>
            </div>
          ))}
        </div>
      );

    case 'certificates':
      return (
        <ul className={s.rows}>
          {entries.map((e) => (
            <Row
              key={e.id}
              icon={<Glyph.medal />}
              name={e.name}
              meta={[
                e.issuer,
                e.issueDate && `Issued ${e.issueDate}`,
                e.doesNotExpire ? 'No expiration' : e.expirationDate && `Expires ${e.expirationDate}`,
              ]}
              end={!anonymous && <IdLink id={e.credentialId} url={e.credentialUrl} label="Credential" />}
            />
          ))}
        </ul>
      );

    case 'courses':
      return (
        <ul className={s.rows}>
          {entries.map((e) => (
            <Row
              key={e.id}
              iconTop
              icon={<Glyph.book />}
              name={e.name}
              meta={[
                e.provider,
                e.category,
                e.completionDate && `Completed ${e.completionDate}`,
                e.durationHours && `${e.durationHours}h`,
              ]}
              end={!anonymous && <IdLink id={e.certificateId} url={e.certificateUrl} label="Certificate" />}
            >
              {hasText(e.desc) && <RichText html={e.desc} className={s.rowSub} />}
              {e.skills?.length > 0 && (
                <span className={s.rowSub}>
                  <span className={s.rowLabel}>Skills:</span> {e.skills.join(' · ')}
                </span>
              )}
            </Row>
          ))}
        </ul>
      );

    case 'awards':
      return (
        <ul className={s.rows}>
          {entries.map((e) => (
            <Row
              key={e.id}
              iconTop
              icon={<Glyph.trophy />}
              name={e.name}
              meta={[e.organization, e.level, e.date]}
              end={!anonymous && <IdLink url={e.link} label="View" />}
            >
              {hasText(e.desc) && <RichText html={e.desc} className={s.rowSub} />}
            </Row>
          ))}
        </ul>
      );

    case 'website':
      return (
        <div className={s.stack}>
          {entries.map((e) => {
            const href = webUrl(e.url);
            const address = bare(e.url);
            const name = String(e.name || '').trim();
            return (
              <Entry
                key={e.id}
                // The site's name and address point at the candidate: hidden until the unlock.
                title={
                  anonymous ? (
                    <HiddenChip title="Unlock to see the website">Website hidden</HiddenChip>
                  ) : (
                    <OutLink href={href} className={s.siteLink}>
                      {name || address}
                      {href && <Glyph.external />}
                    </OutLink>
                  )
                }
                pills={[e.type && <Pill key="type">{e.type}</Pill>, e.featured && <Pill key="featured" gold>Featured</Pill>]}
                // The address under the name, unless the name is the address.
                sub={
                  !anonymous &&
                  address &&
                  address.toLowerCase() !== name.toLowerCase() && (
                    <Sub
                      parts={[
                        <WithIcon key="address" icon={<Glyph.globe />}>
                          {address}
                        </WithIcon>,
                      ]}
                    />
                  )
                }
              >
                {hasText(e.desc) && <RichText html={e.desc} className={s.desc} />}
              </Entry>
            );
          })}
        </div>
      );

    case 'interests':
      // The icon in its soft colour and the name, nothing more (user, 2026-12-16: no
      // description; the candidate picks the colour, gold by default).
      return (
        <ul className={s.interests}>
          {entries.map((e) => {
            const tone = interestColor(e.color);
            return (
              <li className={s.interest} key={e.id}>
                {e.icon && (
                  <span
                    className={s.interestIcon}
                    aria-hidden="true"
                    style={{ '--tone-bg': tone.bg, '--tone-ring': tone.ring, '--tone-ink': tone.ink }}
                  >
                    <Icon name={e.icon} size={18} />
                  </span>
                )}
                <span className={s.interestName}>{e.name}</span>
              </li>
            );
          })}
        </ul>
      );

    case 'projects':
      return (
        <div className={s.stack}>
          {entries.map((e) => {
            const notes = [
              ['Challenge', e.challenge],
              ['Solution', e.solution],
              ['Impact', e.impact],
            ].filter(([, html]) => hasText(html));
            const tags = [...new Set([...(e.technologies || []), ...(e.skills || [])])];
            const repo = !anonymous && webUrl(e.githubUrl);
            return (
              <Entry
                key={e.id}
                now={!!e.currentlyWorking}
                title={e.name}
                when={range(e.start, e.currentlyWorking ? 'Present' : e.end)}
                sub={<Sub parts={[e.role]} />}
              >
                {hasText(e.desc) && <RichText html={e.desc} className={s.desc} />}
                {notes.length > 0 && (
                  <div className={s.notes}>
                    {notes.map(([label, html]) => (
                      <div key={label} className={s.noteRow}>
                        <span className={s.noteLabel}>{label}</span>
                        <RichText html={html} className={s.noteText} />
                      </div>
                    ))}
                  </div>
                )}
                {(tags.length > 0 || repo) && (
                  <div className={s.foot}>
                    <Tags tags={tags} />
                    {repo && <IdLink url={e.githubUrl} label="Repository" />}
                  </div>
                )}
              </Entry>
            );
          })}
        </div>
      );

    case 'organisations':
      // Cards, no icons.
      return (
        <div className={s.cards}>
          {entries.map((e) => (
            <Entry
              key={e.id}
              className={s.orgCard}
              now={!!e.currentlyActive}
              title={e.name}
              pills={e.type && <Pill>{e.type}</Pill>}
              when={range(e.start, e.currentlyActive ? 'Present' : e.end)}
              sub={<Sub parts={[e.role]} />}
            >
              {hasText(e.desc) && <RichText html={e.desc} className={s.desc} />}
              {hasText(e.achievements) && <RichText html={e.achievements} className={s.desc} />}
            </Entry>
          ))}
        </div>
      );

    case 'publications':
      return (
        <div className={s.stack}>
          {entries.map((e) => {
            const doi = !anonymous && String(e.doi || '').trim();
            const url = !anonymous && webUrl(e.url);
            const authors = anonymous ? [] : (e.coAuthors || []).filter(Boolean);
            return (
              <Entry
                key={e.id}
                title={e.title}
                pills={e.type && <Pill>{e.type}</Pill>}
                when={e.date}
                sub={
                  e.publisher && (
                    <Sub
                      parts={[
                        <WithIcon key="publisher" icon={<Glyph.doc />}>
                          {e.publisher}
                        </WithIcon>,
                      ]}
                    />
                  )
                }
              >
                {hasText(e.desc) && <RichText html={e.desc} className={s.desc} />}
                {(doi || url || authors.length > 0) && (
                  <div className={s.pubFoot}>
                    {(doi || url) && (
                      <span className={s.pubLinks}>
                        {doi && <span className={s.doi}>DOI {doi}</span>}
                        {url && <IdLink url={url} label="View publication" />}
                      </span>
                    )}
                    {authors.length > 0 && (
                      <span className={s.authors}>
                        <Glyph.people />
                        <span>
                          with{' '}
                          {authors.map((name, i) => (
                            <Fragment key={`${name}-${i}`}>
                              {i > 0 && ', '}
                              <strong>{name}</strong>
                            </Fragment>
                          ))}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </Entry>
            );
          })}
        </div>
      );

    default:
      // The candidate's own sections (title, subtitle, dates, location, text, tags).
      return (
        <div className={s.stack}>
          {entries.map((e) => (
            <Entry
              key={e.id}
              title={e.title}
              when={range(e.start, e.end)}
              sub={
                <Sub
                  parts={[
                    e.subtitle,
                    e.location && (
                      <WithIcon key="location" icon={<Glyph.pin />}>
                        {e.location}
                      </WithIcon>
                    ),
                  ]}
                />
              }
            >
              {hasText(e.desc) && <RichText html={e.desc} className={s.desc} />}
              <Tags tags={e.tags} />
            </Entry>
          ))}
        </div>
      );
  }
}

// How far apart a section's name and its content sit, as in the design: 20 on the timeline,
// 14 on certificates and tiles, 18 over entries with a line between, 6 over courses and awards
// (their rows start with room of their own), 16 elsewhere.
const gapOf = (sec) => {
  if (sec.kind === 'skill' || sec.kind === 'lang') return 'tight';
  if (sec.kind !== 'list') return undefined;
  switch (sec.schema) {
    case 'experience':
      return 'loose';
    case 'certificates':
    case 'interests':
      return 'tight';
    case 'courses':
    case 'awards':
      return 'rows';
    case 'education':
    case 'organisations':
      return undefined;
    default:
      return 'mid';
  }
};

/**
 * The sections, in the candidate's order. The work preferences are the strip; right under
 * the header (the first section) it needs no name. A section the candidate hid from the CV
 * (the editor's section menu) isn't there; companies don't even get it.
 */
const CvSections = ({ sections = [], anonymous = false }) =>
  sections.map((sec, i) => {
    if (sec.hidden) return null;
    if (sec.kind === 'prefs') {
      const items = prefsFromData(sec.data);
      if (!items.length) return null;
      return i === 0 ? (
        <CvPrefs key={sec.id} items={items} />
      ) : (
        <CvSection key={sec.id} title={sec.title}>
          <CvPrefs items={items} />
        </CvSection>
      );
    }
    const body = sectionBody(sec, anonymous);
    return (
      body && (
        <CvSection key={sec.id} title={sec.title} gap={gapOf(sec)}>
          {body}
        </CvSection>
      )
    );
  });

export default CvSections;
