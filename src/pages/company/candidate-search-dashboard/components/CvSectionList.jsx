import Icon from 'components/AppIcon';
import { isRichText } from 'utils/richText';
import { SecIcon } from '../../../candidate/candidate-profile/edit/icons';
import styles from '../styles/drawer.module.scss';

// The CV's sections under the Summary, in the order the candidate gave them (sectionsFromBackend):
// every kind the CV editor has, drawn as the candidate's own CV draws them (CvPreview).
// Until the CV is unlocked nothing on it points at the candidate: employers and personal sites
// show as a striped bar, and no link, credential ID or co-author shows.

const shown = (entries) => (entries || []).filter((e) => e.visible !== false);
// Rich text with any words in it (an emptied editor leaves "<p><br></p>").
const hasText = (html) => /\S/.test(String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' '));
// The editor's "04/2021" as this CV has always shown it: "Apr 2021" (a year or "Present" stays as it is).
const month = (value) => {
  const m = String(value || '').match(/^(\d{1,2})\/(\d{4})$/);
  if (!m) return value;
  return new Date(Date.UTC(+m[2], +m[1] - 1, 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const dates = (start, end) => [month(start), month(end)].filter(Boolean).join(' — ');
// A web address only: anything else (a "javascript:" one) never becomes a link.
const webUrl = (url) => (/^https?:\/\/\S+$/i.test(String(url || '').trim()) ? String(url).trim() : null);

// The candidate's rich text, sanitized by the backend on save (sanitizeRichText).
const Rich = ({ html, className = styles.xpDesc }) => <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;

const Linked = ({ url, revealed, children }) => {
  const href = revealed ? webUrl(url) : null;
  return href ? (
    <a className={styles.cvLink} href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  ) : (
    children
  );
};

// "Issuer · Issued Mar 2024 · No expiration", the parts given.
const Meta = ({ parts }) =>
  parts.filter(Boolean).map((part, i) => (
    <span key={i} className={styles.certMeta}>
      <span className={styles.certSep} aria-hidden="true">·</span>
      {part}
    </span>
  ));

const Tags = ({ tags }) =>
  tags?.length > 0 && (
    <div className={styles.xpTags}>
      {tags.map((tag) => (
        <span key={tag} className={styles.tag}>{tag}</span>
      ))}
    </div>
  );

// A job, a project, an organization, a publication, a custom entry: title and dates, a line under.
const Item = ({ title, when, sub, children }) => (
  <div className={styles.xp}>
    <span className={styles.xpRole}>{title}</span>
    <span className={styles.xpDate}>{when}</span>
    {sub && <div className={styles.xpCo}>{sub}</div>}
    {children}
  </div>
);

// A certificate, a course, an award, a website: an icon, the name and what's known about it.
const Cert = ({ icon, name, meta, children }) => (
  <div className={styles.cert}>
    <span className={styles.certIcon} aria-hidden="true">
      <SecIcon kind={icon} />
    </span>
    <div className={styles.certBody}>
      <div className={styles.certRow}>
        <b>{name}</b>
        <Meta parts={meta} />
      </div>
      {children}
    </div>
  </div>
);

/** What one section shows, or null when there's nothing in it to show. */
function sectionBody(sec, revealed) {
  if (sec.kind === 'text') {
    if (!hasText(sec.text)) return null;
    return isRichText(sec.text) ? (
      <Rich html={sec.text} className={`${styles.about} ${styles.aboutRich}`} />
    ) : (
      <p className={styles.about}>{sec.text}</p>
    );
  }
  if (sec.kind === 'prefs') return null;

  const entries = shown(sec.entries);
  if (!entries.length) return null;

  if (sec.kind === 'skill') {
    return (
      <div className={styles.skills}>
        {entries.map((e) => (
          <span key={e.id || e.name} className={styles.tag}>{e.name || e.title}</span>
        ))}
      </div>
    );
  }

  if (sec.kind === 'lang') {
    return (
      <div className={styles.langs}>
        {entries.map((e) => (
          <div className={styles.lang} key={e.id || e.name}>
            <span className={styles.ln}>{e.name}</span>
            <span className={styles.lvwrap}>
              <span className={styles.lv}>{e.level}</span>
              {e.note && <span className={styles.lnote}><span className={styles.dot} />{e.note}</span>}
            </span>
          </div>
        ))}
      </div>
    );
  }

  switch (sec.schema) {
    case 'experience':
      return entries.map((e) => (
        <Item
          key={e.id}
          title={e.role}
          when={dates(e.start, e.end)}
          sub={
            <>
              {/* Striped bar until unlocked, the employer's name after. */}
              <span className={styles.priv}>{revealed ? e.company : ''}</span>
              {e.location ? ` · ${e.location}` : ''}
            </>
          }
        >
          {hasText(e.desc) && <Rich html={e.desc} />}
          <Tags tags={e.tags} />
        </Item>
      ));

    case 'education':
      return (
        <div className={styles.eduList}>
          {entries.map((e) => (
            <div className={styles.edu} key={e.id}>
              <div>
                <div className={styles.eduName}>{e.degree}</div>
                <div className={styles.eduSub}>{[e.school, e.location].filter(Boolean).join(' · ')}</div>
                {hasText(e.desc) && <Rich html={e.desc} className={styles.eduDesc} />}
              </div>
              <div className={styles.eduDate}>{dates(e.start, e.end)}</div>
            </div>
          ))}
        </div>
      );

    case 'certificates':
      return (
        <div className={styles.certs}>
          {entries.map((e) => (
            <Cert
              key={e.id}
              icon="certificates"
              name={<Linked url={e.credentialUrl} revealed={revealed}>{e.name}</Linked>}
              meta={[
                e.issuer,
                e.issueDate && `Issued ${month(e.issueDate)}`,
                e.doesNotExpire ? 'No expiration' : e.expirationDate && `Expires ${month(e.expirationDate)}`,
              ]}
            >
              {revealed && e.credentialId && <div className={styles.certSub}>ID: {e.credentialId}</div>}
            </Cert>
          ))}
        </div>
      );

    case 'interests':
      return (
        <div className={styles.interests}>
          {entries.map((e) => (
            <div className={styles.interest} key={e.id}>
              {e.icon && (
                <span className={styles.interestIcon} aria-hidden="true">
                  <Icon name={e.icon} size={18} />
                </span>
              )}
              <div className={styles.interestText}>
                {e.name && <div className={styles.interestName}>{e.name}</div>}
                {hasText(e.desc) && <Rich html={e.desc} className={styles.interestDesc} />}
              </div>
            </div>
          ))}
        </div>
      );

    case 'projects':
      return entries.map((e) => (
        <Item key={e.id} title={e.name} when={dates(e.start, e.currentlyWorking ? 'Present' : e.end)} sub={e.role}>
          {hasText(e.desc) && <Rich html={e.desc} />}
          {[
            ['Challenge', e.challenge],
            ['Solution', e.solution],
            ['Impact', e.impact],
          ].map(
            ([label, html]) =>
              hasText(html) && (
                <div key={label} className={styles.xpNote}>
                  <b>{label}: </b>
                  <span dangerouslySetInnerHTML={{ __html: html }} />
                </div>
              ),
          )}
          <Tags tags={[...new Set([...(e.technologies || []), ...(e.skills || [])])]} />
          {revealed && webUrl(e.githubUrl) && (
            <div className={styles.xpNote}>
              <Linked url={e.githubUrl} revealed>Repository</Linked>
            </div>
          )}
        </Item>
      ));

    case 'courses':
      return (
        <div className={styles.certs}>
          {entries.map((e) => (
            <Cert
              key={e.id}
              icon="courses"
              name={<Linked url={e.certificateUrl} revealed={revealed}>{e.name}</Linked>}
              meta={[
                e.provider,
                e.category,
                e.completionDate && `Completed ${month(e.completionDate)}`,
                e.durationHours && `${e.durationHours}h`,
                revealed && e.certificateId && `ID: ${e.certificateId}`,
              ]}
            >
              {hasText(e.desc) && <Rich html={e.desc} className={styles.certSub} />}
              {e.skills?.length > 0 && <div className={styles.certSub}>Skills: {e.skills.join(' · ')}</div>}
            </Cert>
          ))}
        </div>
      );

    case 'awards':
      return (
        <div className={styles.certs}>
          {entries.map((e) => (
            <Cert
              key={e.id}
              icon="awards"
              name={<Linked url={e.link} revealed={revealed}>{e.name}</Linked>}
              meta={[e.organization, e.level, month(e.date)]}
            >
              {hasText(e.desc) && <Rich html={e.desc} className={styles.certSub} />}
            </Cert>
          ))}
        </div>
      );

    case 'organisations':
      return entries.map((e) => (
        <Item
          key={e.id}
          title={e.name}
          when={dates(e.start, e.currentlyActive ? 'Present' : e.end)}
          sub={[e.role, e.type].filter(Boolean).join(' · ')}
        >
          {hasText(e.desc) && <Rich html={e.desc} />}
          {hasText(e.achievements) && <Rich html={e.achievements} />}
        </Item>
      ));

    case 'publications':
      return entries.map((e) => (
        <Item key={e.id} title={e.title} when={month(e.date)} sub={[e.type, e.publisher].filter(Boolean).join(' · ')}>
          {hasText(e.desc) && <Rich html={e.desc} />}
          {revealed && (e.doi || webUrl(e.url)) && (
            <div className={styles.xpNote}>
              {e.doi && <span>DOI: {e.doi}</span>}
              {e.doi && webUrl(e.url) && ' · '}
              {webUrl(e.url) && <Linked url={e.url} revealed>View publication</Linked>}
            </div>
          )}
          {revealed && <Tags tags={e.coAuthors} />}
        </Item>
      ));

    case 'website':
      return (
        <div className={styles.certs}>
          {entries.map((e) => (
            <Cert
              key={e.id}
              icon="web"
              // The site's name points at the candidate: a striped bar until unlocked.
              name={revealed ? <Linked url={e.url} revealed>{e.name || e.url}</Linked> : <span className={styles.priv} />}
              meta={[e.type, e.featured && 'Featured']}
            >
              {hasText(e.desc) && <Rich html={e.desc} className={styles.certSub} />}
            </Cert>
          ))}
        </div>
      );

    default:
      // The candidate's own sections (title, subtitle, dates, location, text, tags).
      return entries.map((e) => (
        <Item key={e.id} title={e.title} when={dates(e.start, e.end)} sub={[e.subtitle, e.location].filter(Boolean).join(' · ')}>
          {hasText(e.desc) && <Rich html={e.desc} />}
          <Tags tags={e.tags} />
        </Item>
      ));
  }
}

const CvSectionList = ({ sections = [], revealed = false }) =>
  sections.map((sec) => {
    const body = sectionBody(sec, revealed);
    return (
      body && (
        <div className={styles.sec} key={sec.id}>
          <div className={styles.secHead}><b>{sec.title}</b></div>
          {body}
        </div>
      )
    );
  });

export default CvSectionList;
