import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatLocation } from 'utils/countries';
import { useNavigate } from 'react-router';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { loadProfile } from './profileStore';
import { EMPTY_PREFERENCES, createEmptyState, initials, srPlural, salaryRow, DEFAULT_PHONE_CODE } from './edit/data';
import {
  candidateToBasics,
  DEDICATED_LIST_RESOURCES,
  getMyReach,
  mergeCustomSections,
  preferencesToFrontend,
  statusToBackend,
  updateMyCandidate,
} from './candidateApi';
import { useCurrentUser } from '../../../lib/CurrentUserContext';
import { useMyCandidateProfile } from '../../../hooks/useMyCandidateProfile';
import SearchGateNotice from './SearchGateNotice';
import './styles.scss';

// Icons per the 2026-12-15 CandCVSidebar2 design: search / inbox / moon.
const STATUS_OPTIONS = [
  {
    key: 'active',
    tone: 'green',
    title: 'Actively looking',
    desc: 'Open to all companies',
    icon: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4.2-4.2" />
      </>
    ),
  },
  {
    key: 'open',
    tone: 'amber',
    title: 'Open to offers',
    desc: 'Employed, but listening',
    icon: (
      <>
        <path d="M3.5 13.5 6 5.5h12l2.5 8" />
        <path d="M3.5 13.5V19h17v-5.5h-5a3.5 3.5 0 0 1-7 0z" />
      </>
    ),
  },
  {
    key: 'off',
    tone: 'grey',
    title: 'Not interested',
    desc: 'Hidden from search',
    icon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  },
];

// The periods "Your reach" can show (the backend's reach.ts), each number counting companies.
const REACH_PERIODS = [
  { value: '30d', label: 'Last 30 days' },
  { value: '6m', label: 'Last 6 months' },
  { value: '1y', label: 'Last year' },
  { value: 'all', label: 'All time' },
];

// Circumference of the Profile strength ring (r = 25 in its 62 × 62 viewBox).
const RING_LENGTH = 2 * Math.PI * 25;

const hasText = (html) => /\S/.test((html || '').replace(/<[^>]*>/g, ''));

const prefsRows = (d) => {
  const salary = salaryRow(d);
  const notice = d.noticeNum ? `${d.noticeNum} ${srPlural(d.noticeNum, d.noticeUnit || '')}` : '';
  return [
    ['Work mode', d.mode],
    ['Type', d.type],
    salary ? [salary.label, salary.lines.map((line, i) => <React.Fragment key={line}>{i > 0 && <br />}{line}</React.Fragment>)] : null,
    ['Availability', notice],
  ].filter((r) => r && (Array.isArray(r[1]) ? r[1].length : r[1]));
};

// Sizes every chip to the width of the widest one (measured, not fixed), so short
// interests don't stretch to fill a grid column but the row still stays aligned.
const InterestGrid = ({ entries }) => {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chips = Array.from(el.querySelectorAll('.interest-chip'));
    chips.forEach((c) => {
      c.style.width = 'auto';
    });
    let max = 0;
    chips.forEach((c) => {
      max = Math.max(max, c.getBoundingClientRect().width);
    });
    chips.forEach((c) => {
      c.style.width = max ? `${Math.ceil(max)}px` : '';
    });
  });

  return (
    <div className="interest-grid" ref={ref}>
      {entries.map((e) => (
        <div className="interest-chip" key={e.id}>
          {e.icon && (
            <span className="ic">
              <Icon name={e.icon} size={18} />
            </span>
          )}
          <div className="interest-chip-text">
            {e.name && <div className="interest-chip-name">{e.name}</div>}
            {hasText(e.desc) && <p className="interest-chip-desc rich" dangerouslySetInnerHTML={{ __html: e.desc }} />}
          </div>
        </div>
      ))}
    </div>
  );
};

const CandidateProfile = () => {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const { candidate } = useMyCandidateProfile();
  const [profile, setProfile] = useState(() => loadProfile(user?.id) || createEmptyState());
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState(profile.basics.status || 'open');
  const [currentEmployer, setCurrentEmployer] = useState(profile.basics.currentEmployer || '');
  // "Your reach": every period's numbers come at once, so switching period asks nothing more.
  const [reach, setReach] = useState(null);
  const [reachPeriod, setReachPeriod] = useState('30d');

  useEffect(() => {
    getMyReach().then(setReach).catch(() => {});
  }, []);

  // Merge real basics + links + experience + education from the backend once
  // loaded — other sections stay local/mock until their own wiring step.
  useEffect(() => {
    if (!candidate) return;
    const realBasics = candidateToBasics(candidate, user?.email);
    const backendCustomSections = candidate.customSections || [];
    const backendPreferences = preferencesToFrontend(candidate.preferences);
    const listEntriesByType = {};
    for (const { type, candidateField, toFrontend } of DEDICATED_LIST_RESOURCES) {
      listEntriesByType[type] = (candidate[candidateField] || []).map(toFrontend);
    }
    // What the backend doesn't have is shown empty, not kept from an earlier local copy.
    const hasBackendSummary = backendCustomSections.some((s) => s.type === 'summary');
    setProfile((prev) => ({
      ...prev,
      basics: { ...prev.basics, ...realBasics, photo: prev.basics.photo || realBasics.photo },
      sections: mergeCustomSections(prev.sections, backendCustomSections).map((sec) => {
        if (listEntriesByType[sec.type]) return { ...sec, entries: listEntriesByType[sec.type] };
        if (sec.type === 'preferences') return { ...sec, data: { ...EMPTY_PREFERENCES, ...(backendPreferences || {}) } };
        if (sec.type === 'summary' && !hasBackendSummary) return { ...sec, text: '' };
        return sec;
      }),
    }));
    setStatus(realBasics.status);
    setCurrentEmployer(realBasics.currentEmployer);
  }, [candidate, user?.email]);

  const handleStatusChange = (key) => {
    if (key === status) return;
    const previous = status;
    setStatus(key);
    updateMyCandidate({ status: statusToBackend(key) }).catch(() => setStatus(previous));
  };

  const handleCurrentEmployerBlur = (e) => {
    const value = e.target.value;
    if (value === (profile.basics.currentEmployer || '')) return;
    updateMyCandidate({ currentEmployerName: value }).catch(() => {});
  };

  const { basics } = profile;

  const roleLine = [basics.role, basics.years && `${basics.years} years`].filter(Boolean).join(' · ');
  const userInitials = initials(basics.name);

  // Mirrors backend calculateProfileStrength's buckets exactly (candidates.service.ts)
  // so each checklist item reflects the same criteria that produced the percentage —
  // photo is deliberately not one of them, it no longer contributes to the score.
  const strengthItems = useMemo(() => {
    if (!candidate) return [];
    const experiences = candidate.experiences || [];
    const education = candidate.education || [];
    const skills = candidate.skills || [];
    const languages = candidate.languages || [];
    const summary = (candidate.customSections || []).find((s) => s.type === 'summary');
    const summaryLength = (summary?.textContent || '').replace(/<[^>]*>/g, '').length;

    return [
      {
        key: 'basics',
        label: 'Basics added',
        done: !!(candidate.name && candidate.roleTitle && candidate.location && candidate.phone),
      },
      { key: 'experience', label: 'Work experience added', done: experiences.length >= 1 },
      { key: 'experience3', label: '3+ work experiences', done: experiences.length >= 3 },
      { key: 'education', label: 'Education added', done: education.length >= 1 },
      { key: 'skills', label: '3+ skills added', done: skills.length >= 3 },
      { key: 'languages', label: 'Languages added', done: languages.length >= 1 },
      { key: 'summary', label: 'Summary (200+ characters)', done: summaryLength >= 200 },
    ];
  }, [candidate]);
  const strengthPct = candidate?.profileStrength ?? 0;
  const strengthLeft = strengthItems.filter((item) => !item.done).length;
  const strengthComplete = strengthItems.length > 0 && strengthLeft === 0;

  return (
    <div className="cp-page">
      <title>My profile · Talentmon</title>

      <main className="page">
        <div className="wrap">
          <div className="greet">
            <h1>Your profile</h1>
            <p>This is your CV. Keep it sharp — it&apos;s the only thing companies see.</p>
          </div>

          {/* TOOLBAR */}
          <div className="toolbar">
            <button type="button" className="btn btn-ghost" onClick={() => setPreview((v) => !v)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>
              <span className="lbl">{preview ? 'Back to my view' : 'Preview as a company sees it'}</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/candidate-profile/edit')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
              Edit profile
            </button>
            <span className="spacer" />
            <span className="hint">
              {preview ? 'Showing the anonymous view companies get before unlocking' : "You're viewing your full profile"}
            </span>
          </div>

          {/* Until the CV has what Search needs, companies can't find it: say what's missing. */}
          <SearchGateNotice missing={candidate?.searchMissing} status={status} />

          {/* DASH */}
          <div className="dash">
            {/* ===== CV DOCUMENT ===== */}
            <article className={`card cv${preview ? ' company-view' : ''}`} id="cv">
              <div className="cv-banner">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                <span>This is the anonymous view. Your <b>name, photo, contact and current employer</b> stay hidden until a company spends a credit to unlock you.</span>
              </div>

              <div className="cv-head">
                {(!basics.photoHidden || preview) && (
                  <div className="cv-photo">
                    {basics.photo ? <img alt="" src={basics.photo} /> : <span className="mono">{userInitials}</span>}
                    <span className="lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
                  </div>
                )}
                <div className="cv-id">
                  <div className="cv-name"><span className="real">{basics.name || 'No name'}</span><span className="anon">{candidate?.anonCode ? `Candidate · ${candidate.anonCode}` : 'Candidate'}</span></div>
                  <div className="cv-role">{roleLine}</div>
                  <div className="cv-loc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg><span>{formatLocation(basics.location, basics.country)}</span></div>
                  <span className="cv-lockpill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>Name &amp; contact unlock for 1 credit</span>
                </div>
              </div>
              {(basics.email || basics.phone || basics.linkedin || (basics.links || []).some((lk) => lk.url || lk.label)) && (
                <div className="cv-contact-strip">
                  {basics.email && (
                    <span className="cv-c"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg><span className="priv">{basics.email}</span></span>
                  )}
                  {basics.phone && (
                    <span className="cv-c"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.6 3 .2 2 .7 2.6a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.5-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2z" /></svg><span className="priv">{[basics.phoneCode || DEFAULT_PHONE_CODE, basics.phone].filter(Boolean).join(' ')}</span></span>
                  )}
                  {basics.linkedin && (
                    <span className="cv-c"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="3" /><path d="M7 10v7M7 7v.01M11 17v-4a2 2 0 0 1 4 0v4" strokeLinecap="round" /></svg><span className="priv">{basics.linkedin}</span></span>
                  )}
                  {(basics.links || []).filter((lk) => lk.url || lk.label).map((lk) => (
                    <span className="cv-c" key={lk.id}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
                      <span className="priv">
                        {lk.url ? (
                          <a href={lk.url} target="_blank" rel="noopener noreferrer">
                            {lk.label || lk.url}
                          </a>
                        ) : (
                          lk.label
                        )}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {profile.sections.map((sec) => {
                if (sec.kind === 'text') {
                  if (!hasText(sec.text)) return null;
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="cv-about rich" dangerouslySetInnerHTML={{ __html: sec.text }} />
                    </section>
                  );
                }

                if (sec.kind === 'prefs') {
                  const rows = prefsRows(sec.data);
                  if (!rows.length) return null;
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="prefs">
                        {rows.map((r) => (
                          <div className="pref" key={r[0]}>
                            <span className="pl">{r[0]}</span>
                            <span className="pv">{r[1]}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                const vis = sec.entries.filter((e) => e.visible);
                if (!vis.length) return null;

                if (sec.kind === 'skill') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="skills">
                        {vis.map((e) => (
                          <span className="tag" key={e.id}>{e.name}</span>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (sec.kind === 'lang') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="langs">
                        {vis.map((e) => (
                          <div className="lang" key={e.id}>
                            <span className="ln">{e.name}</span>
                            <span className="lvwrap">
                              <span className="lv">{e.level || ''}</span>
                              {e.note && (
                                <span className="lnote"><span className="dot">·</span>{e.note}</span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (sec.schema === 'education') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      {vis.map((e) => (
                        <div className="edu" key={e.id}>
                          <div>
                            <div className="edu-name">{e.degree || ''}</div>
                            <div className="edu-sub">{[e.school, e.location].filter(Boolean).join(' · ')}</div>
                            {hasText(e.desc) && <div className="edu-desc rich" dangerouslySetInnerHTML={{ __html: e.desc }} />}
                          </div>
                          <div className="edu-date">{[e.start, e.end].filter(Boolean).join(' — ')}</div>
                        </div>
                      ))}
                    </section>
                  );
                }

                if (sec.schema === 'certificates') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="certs">
                        {vis.map((e) => {
                          const metaParts = [
                            e.issuer,
                            e.issueDate && `Issued ${e.issueDate}`,
                            e.doesNotExpire ? 'No expiration' : (e.expirationDate && `Expires ${e.expirationDate}`),
                          ].filter(Boolean);
                          const linkIcon = (
                            <a
                              href={e.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="cert-link-ic"
                              aria-label="Has credential link"
                              title="View credential"
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                <path d="M15 3h6v6" />
                                <path d="M10 14 21 3" />
                              </svg>
                            </a>
                          );
                          return (
                            <div className="cert" key={e.id}>
                              <span className="ci">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <circle cx="12" cy="8" r="6" />
                                  <path d="M9 8.2 11 10.2 15 6.2" />
                                  <path d="M8.3 13.5 7 21l5-3 5 3-1.3-7.5" />
                                </svg>
                              </span>
                              <div className="cert-body">
                                <div className="cert-row">
                                  <b>{e.credentialUrl ? <a href={e.credentialUrl} target="_blank" rel="noopener noreferrer">{e.name}</a> : e.name}</b>
                                  {metaParts.map((part, i) => (
                                    <span key={i}><span className="dot">·</span>{part}</span>
                                  ))}
                                  {!e.credentialId && e.credentialUrl && linkIcon}
                                </div>
                                {e.credentialId && (
                                  <div className="cert-row cert-id-row">
                                    <span>ID: {e.credentialId}</span>
                                    {e.credentialUrl && linkIcon}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                }

                if (sec.schema === 'interests') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <InterestGrid entries={vis} />
                    </section>
                  );
                }

                if (sec.schema === 'projects') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      {vis.map((e) => (
                        <div className="xp" key={e.id}>
                          <div className="xp-role">{e.name}</div>
                          <div className="xp-date">{[e.start, e.currentlyWorking ? 'Present' : e.end].filter(Boolean).join(' — ')}</div>
                          {e.role && <div className="xp-co">{e.role}</div>}
                          {hasText(e.desc) && <p className="xp-desc rich" dangerouslySetInnerHTML={{ __html: e.desc }} />}
                          {hasText(e.challenge) && (
                            <p className="xp-desc"><b>Challenge: </b><span dangerouslySetInnerHTML={{ __html: e.challenge }} /></p>
                          )}
                          {hasText(e.solution) && (
                            <p className="xp-desc"><b>Solution: </b><span dangerouslySetInnerHTML={{ __html: e.solution }} /></p>
                          )}
                          {hasText(e.impact) && (
                            <p className="xp-desc"><b>Impact: </b><span dangerouslySetInnerHTML={{ __html: e.impact }} /></p>
                          )}
                          {e.technologies && e.technologies.length > 0 && (
                            <div className="xp-tags">
                              {e.technologies.map((t) => (
                                <span className="tag" key={`t-${t}`}>{t}</span>
                              ))}
                            </div>
                          )}
                          {e.skills && e.skills.length > 0 && (
                            <div className="xp-tags">
                              {e.skills.map((t) => (
                                <span className="tag" key={`s-${t}`}>{t}</span>
                              ))}
                            </div>
                          )}
                          {e.githubUrl && (
                            <a
                              href={e.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="cert-link-ic"
                              aria-label="GitHub repository"
                              title="View on GitHub"
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                <path d="M15 3h6v6" />
                                <path d="M10 14 21 3" />
                              </svg>
                            </a>
                          )}
                        </div>
                      ))}
                    </section>
                  );
                }

                if (sec.schema === 'courses') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="certs">
                        {vis.map((e) => {
                          const metaParts = [
                            e.provider,
                            e.category,
                            e.completionDate && `Completed ${e.completionDate}`,
                            e.durationHours && `${e.durationHours}h`,
                            e.certificateId && `ID: ${e.certificateId}`,
                          ].filter(Boolean);
                          const linkIcon = e.certificateUrl && (
                            <a
                              href={e.certificateUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="cert-link-ic"
                              aria-label="Has certificate link"
                              title="View certificate"
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                <path d="M15 3h6v6" />
                                <path d="M10 14 21 3" />
                              </svg>
                            </a>
                          );
                          return (
                            <div className="cert" key={e.id}>
                              <span className="ci">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M4 19V6a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2z" />
                                  <path d="M8 8h8M8 12h6" />
                                </svg>
                              </span>
                              <div className="cert-body">
                                <div className="cert-row">
                                  <b>{e.certificateUrl ? <a href={e.certificateUrl} target="_blank" rel="noopener noreferrer">{e.name}</a> : e.name}</b>
                                  {metaParts.map((part, i) => (
                                    <span key={i}><span className="dot">·</span>{part}</span>
                                  ))}
                                  {hasText(e.desc) && (
                                    <span>
                                      <span className="dot">·</span>
                                      <span dangerouslySetInnerHTML={{ __html: e.desc }} />
                                    </span>
                                  )}
                                  {linkIcon}
                                </div>
                                {e.skills && e.skills.length > 0 && (
                                  <div className="cert-row cert-id-row">
                                    <span>Skills: {e.skills.join(' · ')}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                }

                if (sec.schema === 'awards') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="certs">
                        {vis.map((e) => {
                          const metaParts = [e.organization, e.level, e.date].filter(Boolean);
                          return (
                            <div className="cert" key={e.id}>
                              <span className="ci">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <circle cx="12" cy="9" r="6" />
                                  <path d="M9 14.5 7.5 22 12 19l4.5 3L15 14.5" />
                                </svg>
                              </span>
                              <div className="cert-body">
                                <div className="cert-row">
                                  <b>{e.link ? <a href={e.link} target="_blank" rel="noopener noreferrer">{e.name}</a> : e.name}</b>
                                  {metaParts.map((part, i) => (
                                    <span key={i}><span className="dot">·</span>{part}</span>
                                  ))}
                                </div>
                                {hasText(e.desc) && (
                                  <div className="cert-row cert-id-row">
                                    <p className="rich" dangerouslySetInnerHTML={{ __html: e.desc }} />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                }

                if (sec.schema === 'organisations') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      {vis.map((e) => (
                        <div className="xp" key={e.id}>
                          <div className="xp-role">{e.name}</div>
                          <div className="xp-date">{[e.start, e.currentlyActive ? 'Present' : e.end].filter(Boolean).join(' — ')}</div>
                          {(e.role || e.type) && <div className="xp-co">{[e.role, e.type].filter(Boolean).join(' · ')}</div>}
                          {hasText(e.desc) && <p className="xp-desc rich" dangerouslySetInnerHTML={{ __html: e.desc }} />}
                          {hasText(e.achievements) && <p className="xp-desc rich" dangerouslySetInnerHTML={{ __html: e.achievements }} />}
                        </div>
                      ))}
                    </section>
                  );
                }

                if (sec.schema === 'publications') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      {vis.map((e) => (
                        <div className="xp" key={e.id}>
                          <div className="xp-role">{e.title}</div>
                          <div className="xp-date">{e.date || ''}</div>
                          {(e.type || e.publisher) && <div className="xp-co">{[e.type, e.publisher].filter(Boolean).join(' · ')}</div>}
                          {hasText(e.desc) && <p className="xp-desc rich" dangerouslySetInnerHTML={{ __html: e.desc }} />}
                          {(e.doi || e.url) && (
                            <div className="cert-row cert-id-row">
                              {e.doi && <span>DOI: {e.doi}</span>}
                              {e.url && (
                                <a
                                  href={e.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="cert-link-ic"
                                  aria-label="Has link"
                                  title="View publication"
                                >
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                    <path d="M15 3h6v6" />
                                    <path d="M10 14 21 3" />
                                  </svg>
                                </a>
                              )}
                            </div>
                          )}
                          {e.coAuthors && e.coAuthors.length > 0 && (
                            <div className="xp-tags">
                              {e.coAuthors.map((a) => (
                                <span className="tag" key={a}>{a}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </section>
                  );
                }

                if (sec.schema === 'website') {
                  return (
                    <section className="cv-sec" key={sec.id}>
                      {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                      <div className="certs">
                        {vis.map((e) => {
                          const metaParts = [e.type, e.featured && 'Featured'].filter(Boolean);
                          return (
                            <div className="cert" key={e.id}>
                              <span className="ci">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <circle cx="12" cy="12" r="10" />
                                  <path d="M2 12h20" />
                                  <path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z" />
                                </svg>
                              </span>
                              <div className="cert-body">
                                <div className="cert-row">
                                  <b><a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a></b>
                                  {metaParts.map((part, i) => (
                                    <span key={i}><span className="dot">·</span>{part}</span>
                                  ))}
                                </div>
                                {hasText(e.desc) && (
                                  <div className="cert-row cert-id-row">
                                    <p className="rich" dangerouslySetInnerHTML={{ __html: e.desc }} />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                }

                const isExp = sec.schema === 'experience';
                return (
                  <section className="cv-sec" key={sec.id}>
                    {sec.title && <div className="cv-h"><b>{sec.title}</b></div>}
                    {vis.map((e) => {
                      const roleTxt = isExp ? e.role || '' : e.title || '';
                      const coTxt = isExp ? e.company : e.subtitle;
                      return (
                        <div className="xp" key={e.id}>
                          <div className="xp-role">{roleTxt}</div>
                          <div className="xp-date">{[e.start, e.end].filter(Boolean).join(' — ')}</div>
                          {coTxt && (
                            <div className="xp-co">
                              <span className="priv">{coTxt}</span>
                              {e.location ? ` · ${e.location}` : ''}
                            </div>
                          )}
                          {hasText(e.desc) && <p className="xp-desc rich" dangerouslySetInnerHTML={{ __html: e.desc }} />}
                          {e.tags && e.tags.length > 0 && (
                            <div className="xp-tags">
                              {e.tags.map((t) => (
                                <span className="tag" key={t}>{t}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
            </article>

            {/* ===== SIDEBAR (per the 2026-12-14 CandCVSidebar design) ===== */}
            <aside className="side" id="insights">
              {/* STATUS */}
              <section className="sb-card">
                <div className="sb-head">
                  <h2>Your status</h2>
                  <span className="sb-sub">Control who can find you and stay invisible to your current employer.</span>
                </div>
                <div className="sb-status" role="radiogroup" aria-label="Your status">
                  {STATUS_OPTIONS.map((opt) => {
                    const on = status === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className={`sb-opt ${opt.tone}${on ? ' on' : ''}`}
                        onClick={() => handleStatusChange(opt.key)}
                      >
                        <span className="sb-opt-ic" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{opt.icon}</svg>
                        </span>
                        <span className="sb-opt-text">
                          <span className="sb-opt-title">{opt.title}</span>
                          <span className="sb-opt-desc">{opt.desc}</span>
                        </span>
                        <span className="sb-radio" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="sb-employer">
                  <div className="sb-emp-head">
                    <span className="sb-label" id="curco-label">Current employer</span>
                    {currentEmployer.trim() && (
                      <span className="sb-hidden">
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7.5 3v5.6c0 4.4-3.1 8.1-7.5 9.4-4.4-1.3-7.5-5-7.5-9.4V6z" /><path d="M9 12.2l2.1 2.1L15.2 10" /></svg>
                        Hidden
                      </span>
                    )}
                  </div>
                  <label className="sb-field">
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10" /><path d="M8 7h4M8 11h4M8 15h4" /><path d="M2 21h20" /></svg>
                    <input
                      id="curco"
                      type="text"
                      aria-labelledby="curco-label"
                      value={currentEmployer}
                      onChange={(e) => setCurrentEmployer(e.target.value)}
                      onBlur={handleCurrentEmployerBlur}
                    />
                  </label>
                  <p className="sb-emp-note">
                    Recruiters at {currentEmployer.trim() ? <strong>{currentEmployer.trim()}</strong> : 'your employer'} will never see your profile while you&rsquo;re looking.
                  </p>
                </div>
              </section>

              {/* REACH */}
              <section className="sb-card">
                <div className="sb-row">
                  <h2>Your reach</h2>
                  <Select
                    className="sb-period"
                    value={reachPeriod}
                    onChange={setReachPeriod}
                    options={REACH_PERIODS}
                    aria-label="Reach period"
                    fitOptions
                  />
                </div>
                {/* Companies: each counts once however often it opened, saved or unlocked the CV. */}
                <div className="sb-stats">
                  <div className="sb-stat"><span className="n">{reach?.[reachPeriod]?.views ?? '–'}</span><span className="l">Views</span></div>
                  <div className="sb-stat"><span className="n">{reach?.[reachPeriod]?.unlocks ?? '–'}</span><span className="l">Unlocks</span></div>
                  <div className="sb-stat"><span className="n">{reach?.[reachPeriod]?.saves ?? '–'}</span><span className="l">Saved</span></div>
                </div>
                <p className="sb-foot">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18" /><path d="M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.6A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4.4-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
                  You won&rsquo;t see which companies. Privacy works both ways.
                </p>
              </section>

              {/* STRENGTH (per the 2026-12-15 CandProfileStrength design) */}
              <section className={`sb-card sb-strength${strengthComplete ? ' complete' : ''}`}>
                <div className="sb-str-head">
                  <span className="sb-ring" aria-hidden="true">
                    <svg viewBox="0 0 62 62">
                      <circle className="track" cx="31" cy="31" r="25" />
                      <circle
                        className="value"
                        cx="31"
                        cy="31"
                        r="25"
                        strokeDasharray={`${(Math.min(Math.max(strengthPct, 0), 100) / 100) * RING_LENGTH} ${RING_LENGTH}`}
                        transform="rotate(-90 31 31)"
                      />
                    </svg>
                    <span className="pct">{strengthPct}%</span>
                  </span>
                  <div className="sb-str-title">
                    <h2>Profile strength</h2>
                    {strengthItems.length > 0 && (
                      <span className="sb-str-state">
                        <span className="state"><span className="dot" aria-hidden="true" />{strengthComplete ? 'Complete' : `${strengthLeft} ${strengthLeft === 1 ? 'step' : 'steps'} left`}</span>
                        <span className="count">{strengthItems.length - strengthLeft} of {strengthItems.length} steps</span>
                      </span>
                    )}
                  </div>
                </div>
                {strengthItems.length > 0 && (
                  <>
                    <div className="sb-str-tip">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></svg>
                      {strengthComplete ? 'Full profiles match more searches.' : 'Finish these to show up in more searches.'}
                    </div>
                    {/* What's still missing first, then what's done. */}
                    <ul className="sb-str-list">
                      {[...strengthItems].sort((a, b) => Number(a.done) - Number(b.done)).map((item) => (
                        <li className={item.done ? 'done' : 'todo'} key={item.key}>
                          {item.done ? (
                            <span className="ic" aria-hidden="true">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
                            </span>
                          ) : (
                            <span className="ic" aria-hidden="true" />
                          )}
                          <span className="label">{item.label}</span>
                          {!item.done && (
                            <a href="/candidate-profile/edit" className="add" onClick={(e) => { e.preventDefault(); navigate('/candidate-profile/edit'); }}>
                              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
                              Add
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CandidateProfile;
