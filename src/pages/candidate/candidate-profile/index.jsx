import { useEffect, useMemo, useState } from 'react';
import { formatLocation } from 'utils/countries';
import { useNavigate } from 'react-router';
import ContentSwap from 'components/ui/ContentSwap';
import { BoneValue } from 'components/ui/Skeleton';
import Unfold from 'components/ui/Unfold';
import Select from 'components/ui/Select';
import { loadProfile } from './profileStore';
import { createEmptyState, initials, DEFAULT_PHONE_CODE } from './edit/data';
import { CvBanner, CvHeader, CvSheet, contactGroups, unlockText } from './cv/CvParts';
import CvLoading from './cv/CvLoading';
import CvSections from './cv/CvSections';
import {
  candidateToBasics,
  getMyReach,
  sectionsFromBackend,
  statusToBackend,
  updateMyCandidate,
} from './candidateApi';
import { useCurrentUser } from '../../../lib/CurrentUserContext';
import { useMyCandidateProfile } from '../../../hooks/useMyCandidateProfile';
import SearchGateNotice from './SearchGateNotice';
import HiddenProfileNotice from './HiddenProfileNotice';
import Collapse from './edit/Collapse';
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

const CandidateProfile = () => {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const { candidate, error, refetch } = useMyCandidateProfile();
  const [localCopy] = useState(() => loadProfile(user?.id));
  const [profile, setProfile] = useState(() => localCopy || createEmptyState());
  // This browser's copy draws the CV at once; without one, the CV waits for the backend's.
  const [ready, setReady] = useState(!!localCopy);
  // Anonymous CV (what a company sees before it unlocks you) or Unlocked CV (everything, after).
  const [anonymous, setAnonymous] = useState(false);
  const [status, setStatus] = useState(profile.basics.status || 'open');
  const [currentEmployer, setCurrentEmployer] = useState(profile.basics.currentEmployer || '');
  // "Your reach": every period's numbers come at once, so switching period asks nothing more.
  const [reach, setReach] = useState(null);
  const [reachFailed, setReachFailed] = useState(false);
  const [reachPeriod, setReachPeriod] = useState('30d');
  // Profile strength shows its ring and state; the arrow slides the tip and the steps open.
  const [strengthOpen, setStrengthOpen] = useState(false);

  useEffect(() => {
    getMyReach().then(setReach).catch(() => setReachFailed(true));
  }, []);

  // Merge real basics + links + experience + education from the backend once
  // loaded — other sections stay local/mock until their own wiring step.
  useEffect(() => {
    if (!candidate) return;
    const realBasics = candidateToBasics(candidate, user?.email);
    // The sections as saved (which ones, their order, names and icons), with the backend's
    // entries; what the backend doesn't have is shown empty, not kept from an earlier local copy.
    setProfile((prev) => ({
      ...prev,
      basics: { ...prev.basics, ...realBasics, photo: prev.basics.photo || realBasics.photo },
      sections: sectionsFromBackend(candidate, prev.sections),
    }));
    setStatus(realBasics.status);
    setCurrentEmployer(realBasics.currentEmployer);
    setReady(true);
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

          {/* TOOLBAR (2026-12-22 CandProfileHeaderPick design, 02): the sliding Anonymous / Unlocked
              CV toggle, Edit profile in soft gold right beside it. */}
          <div className="toolbar">
            {/* In the order a company sees them: the anonymous CV first, the whole CV once it
                unlocks you. The page opens on Unlocked CV. A white pill slides under the one
                that's on. */}
            <div className={`cv-toggle${anonymous ? '' : ' is-unlocked'}`} role="radiogroup" aria-label="CV view">
              <span className="cv-toggle-pill" aria-hidden="true" />
              <button type="button" role="radio" className={anonymous ? 'on' : ''} aria-checked={anonymous} onClick={() => setAnonymous(true)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>
                Anonymous CV
              </button>
              <button type="button" role="radio" className={anonymous ? '' : 'on'} aria-checked={!anonymous} onClick={() => setAnonymous(false)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 7.6-1.7" /></svg>
                Unlocked CV
              </button>
            </div>
            <button type="button" className="edit-btn" onClick={() => navigate('/candidate-profile/edit')}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg>
              Edit profile
            </button>
          </div>

          {/* Companies can't find the CV: Talentmon hid it, or it lacks what Search needs. */}
          <Unfold when={!!candidate}>
            {candidate?.adminHiddenAt
              ? <HiddenProfileNotice reason={candidate.adminHiddenReason} />
              : <SearchGateNotice missing={candidate?.searchMissing} status={status} />}
          </Unfold>

          {/* DASH */}
          <div className="dash">
            {/* ===== CV DOCUMENT ===== */}
            <ContentSwap id={!ready ? 'failed' : anonymous ? 'anonymous' : 'unlocked'} fallback={<CvLoading card />}>
              {!ready ? error && (
                <div className="cv-failed" role="alert">
                  <h2>Couldn’t load your CV</h2>
                  <p>Check your connection and try again.</p>
                  <button type="button" className="edit-btn" onClick={() => refetch().catch(() => {})}>Try again</button>
                </div>
              ) : <CvSheet card fit={788} id="cv">
                {/* What the anonymous CV hides: CvHeader's name, photo and contacts, and CvSections'
                    employers, websites and links. */}
                {anonymous && (
                  <CvBanner>
                    This is your anonymous CV. Your <strong>name, photo, contact, employers and links</strong> stay hidden until a company spends a credit to unlock you.
                  </CvBanner>
                )}
                <CvHeader
                  anonymous={anonymous}
                  photo={basics.photo}
                  initials={userInitials}
                  name={basics.name}
                  role={basics.role}
                  years={basics.years}
                  location={formatLocation(basics.location, basics.country)}
                  contacts={contactGroups({
                    email: basics.email,
                    phone: basics.phone ? [basics.phoneCode || DEFAULT_PHONE_CODE, basics.phone].join(' ') : '',
                    linkedin: basics.linkedin,
                    links: basics.links,
                  })}
                  lockText={unlockText(1)}
                />
                <CvSections sections={profile.sections} anonymous={anonymous} />
              </CvSheet>}
            </ContentSwap>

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
                    const on = ready && status === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className={`sb-opt ${opt.tone}${on ? ' on' : ''}`}
                        disabled={!ready}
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
                      disabled={!ready}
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
                  {[['views', 'Views'], ['unlocks', 'Unlocks'], ['saves', 'Saved']].map(([key, label]) => (
                    <div key={key} className="sb-stat">
                      <BoneValue ready={reach || reachFailed} w={24} className="n">{reach?.[reachPeriod]?.[key] ?? '–'}</BoneValue>
                      <span className="l">{label}</span>
                    </div>
                  ))}
                </div>
                <p className="sb-foot">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18" /><path d="M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.6A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4.4-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
                  {/* One line in the 326px sidebar (user, 2026-12-22). */}
                  Companies stay anonymous, just like you.
                </p>
              </section>

              {/* STRENGTH (per the 2026-12-15 CandProfileStrength design) */}
              <section className={`sb-card sb-strength${strengthComplete ? ' complete' : ''}${strengthOpen ? ' open' : ''}`}>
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
                    <BoneValue ready={candidate || error} w={22} h={9} className="pct">{candidate ? `${strengthPct}%` : '–'}</BoneValue>
                  </span>
                  <div className="sb-str-title">
                    <h2>Profile strength</h2>
                    {!error && (
                      <BoneValue ready={strengthItems.length > 0} w={120} h={10} className="sb-str-state">
                        <span className="state"><span className="dot" aria-hidden="true" />{strengthComplete ? 'Complete' : `${strengthLeft} ${strengthLeft === 1 ? 'step' : 'steps'} left`}</span>
                        <span className="count">{strengthItems.length - strengthLeft} of {strengthItems.length} steps</span>
                      </BoneValue>
                    )}
                  </div>
                  {/* The arrow opens and closes the steps; its click layer covers the whole header. */}
                  {strengthItems.length > 0 && (
                    <button
                      type="button"
                      className="sb-str-toggle"
                      aria-expanded={strengthOpen}
                      aria-controls="sb-str-body"
                      aria-label={strengthOpen ? 'Hide steps' : 'Show steps'}
                      onClick={() => setStrengthOpen((v) => !v)}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                  )}
                </div>
                {strengthItems.length > 0 && (
                  <Collapse open={strengthOpen} keepMounted>
                    <div className="sb-str-body" id="sb-str-body">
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
                    </div>
                  </Collapse>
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
