import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import Image from 'components/AppImage';
import { hasPhoto, initialsOf } from 'utils/personInitials';
import { isRichText } from 'utils/richText';
import {
  educationLabels,
  availabilityLabels,
  jobTypeLabels,
  candidateCode
} from '../utils/cvHelpers';
import { basisWord, formatSalaryAmount, periodWord, salaryForView, useSalaryView } from 'lib/salaryView';
import styles from '../styles/drawer.module.scss';
import { UnsaveMark } from './CandidateCardParts';

// "Apr 2021" — dates are stored as the 1st of the month at UTC midnight.
const monthYear = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';

// Rich text with any words in it (an emptied editor leaves "<p><br></p>").
const hasText = (html) => /\S/.test(String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' '));

// Search: the header, work preferences and Summary show at once; the rest of the CV waits for
// its request, in whatever order it comes, on a sheet as tall as the screen.
const LOADER_DELAY_MS = 150; // a quicker answer never flashes the loader
const LOADER_MIN_MS = 350; // once shown, the loader stays this long
const LOADER_OUT_MS = 120; // it fades out ...
const REVEAL_MS = 450; // ... and the sections come in one after another (.cvReveal)

/**
 * What shows under the Summary:
 * 'ready'   the CV is here: all of it, no animation (mostly: it loaded while the pointer rested on the card);
 * 'blank'   on its way, its first LOADER_DELAY_MS: the empty sheet;
 * 'loading' still on its way: the loader in the middle of the empty sheet;
 * 'leaving' it came: the loader fades out;
 * 'reveal'  the sections come in;
 * 'failed'  it didn't come: the message and Try again in the middle.
 */
function useRestPhase(cvStatus, candidateId, isOpen) {
  // The loader's steps for one candidate; another candidate's are ignored.
  const [anim, setAnim] = useState({ id: null, stage: null, shownAt: 0 });
  const own = anim.id === candidateId ? anim.stage : null;

  useEffect(() => {
    // A closing drawer keeps what it shows; the steps start over on the next open.
    if (!isOpen) {
      const reset = setTimeout(() => setAnim({ id: null, stage: null, shownAt: 0 }), 400);
      return () => clearTimeout(reset);
    }
    let timer;
    if (cvStatus === 'loading' && !own) {
      timer = setTimeout(() => setAnim({ id: candidateId, stage: 'shown', shownAt: Date.now() }), LOADER_DELAY_MS);
    } else if (cvStatus === 'ready' && own === 'shown') {
      const wait = Math.max(0, LOADER_MIN_MS - (Date.now() - anim.shownAt));
      timer = setTimeout(() => setAnim((a) => ({ ...a, stage: 'leaving' })), wait);
    } else if (own === 'leaving') {
      timer = setTimeout(() => setAnim((a) => ({ ...a, stage: 'reveal' })), LOADER_OUT_MS);
    } else if (own === 'reveal') {
      timer = setTimeout(() => setAnim({ id: null, stage: null, shownAt: 0 }), REVEAL_MS);
    }
    return () => clearTimeout(timer);
  }, [cvStatus, candidateId, isOpen, own, anim.shownAt]);

  if (cvStatus === 'failed') return 'failed';
  if (cvStatus === 'loading') return own ? 'loading' : 'blank';
  if (own === 'shown') return 'loading';
  return own || 'ready';
}

const CandidatePreviewDrawer = ({
  candidates = [],
  activeId = null,
  onClose = () => {},
  bookmarkedCandidates = [],
  purchasedCandidates = [],
  onBookmark = () => {},
  onUnlock = () => {},
  onPrint = () => {},
  unlockCost = 1,
  // Pages whose results are already full-width (list rows, or grids with no
  // room to spare) pass this to keep the drawer overlay+scrim at every
  // viewport width instead of pushing the page content aside on wide screens.
  forceOverlay = false,
  // Which edge of the viewport the drawer slides in from. purchased-profiles
  // uses 'left' since its results sit to the right of the drawer instead of
  // the left (mirror of the search dashboard's filter+results layout).
  side = 'right',
  // 'default' shows the bookmark/unlock actions (search + bookmarks pages).
  // 'purchased' shows send-email/print actions instead, since every profile
  // shown here is already unlocked — there's nothing left to buy or save.
  variant = 'default',
  // Bookmarked passes false: everything listed there is already saved, and the
  // card's own X removes it, so the footer keeps only Unlock.
  showBookmark = true,
  // Viewport width (px) above which the host page pushes its content aside
  // instead of overlaying it with the scrim — must match that page's own
  // push breakpoint so the scrim doesn't stay dimmed after the push kicks in.
  pushBreakpoint = 1502,
  // Search: the rest of the CV (below the Summary) is still on its way
  // ('loading'), or didn't come ('failed', with `onRetry`); see useRestPhase.
  // Other pages have the whole CV already.
  cvStatus = 'ready',
  onRetry = () => {}
}) => {
  const bodyRef = useRef(null);
  const [displayCandidate, setDisplayCandidate] = useState(null);
  // Net or gross, per month or per year: the view picked in the Salary filter.
  const [salaryView] = useSalaryView();
  const [isWidePush, setIsWidePush] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= pushBreakpoint
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(`(min-width: ${pushBreakpoint}px)`);
    const handleChange = (e) => setIsWidePush(e?.matches);
    handleChange(mediaQuery);
    mediaQuery?.addEventListener('change', handleChange);
    return () => mediaQuery?.removeEventListener('change', handleChange);
  }, [pushBreakpoint]);

  const liveIndex = candidates?.findIndex((c) => c?.id === activeId);
  const liveCandidate = liveIndex >= 0 ? candidates?.[liveIndex] : null;
  const isOpen = !!liveCandidate;

  // Keep rendering the last-known candidate while the drawer slides shut so the
  // close transition doesn't flash empty content (the drawer itself always
  // stays mounted — only the `.open` class toggles the transform).
  useEffect(() => {
    if (liveCandidate) setDisplayCandidate(liveCandidate);
  }, [liveCandidate]);

  // The live one while open: the last-known one is set after the paint, so it would show
  // the card's data for a frame after the whole CV came.
  const candidate = liveCandidate || displayCandidate;
  const restPhase = useRestPhase(cvStatus, activeId, isOpen);
  const restShown = restPhase === 'ready' || restPhase === 'reveal';

  useEffect(() => {
    // The previewed candidate can drop out of the result set (unlocked, or
    // filtered out by search/filters while the drawer is open) — close it
    // automatically rather than showing a stale entry.
    if (activeId !== null && liveIndex === -1) {
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, liveIndex]);

  useEffect(() => {
    if (bodyRef?.current) bodyRef.current.scrollTop = 0;
  }, [activeId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    // Escape closes the innermost thing first: an Escape a menu or panel on the page already
    // used (defaultPrevented) isn't for the drawer, and a dropdown list still open (focus
    // left it) closes before the drawer does — Select and Combobox close on "ui-select-open".
    const handleKeyDown = (e) => {
      if (e?.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('[data-floating-menu]')) {
        window.dispatchEvent(new CustomEvent('ui-select-open', { detail: { id: null } }));
        return;
      }
      onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Only what the candidate actually entered — a missing field reads "Not provided", never a made-up value.
  const contact = {
    email: candidate?.email,
    phone: candidate?.phone,
    linkedin: candidate?.linkedin
  };
  const notProvided = <span className={styles.contactMissing}>Not provided</span>;

  const isRevealed = !!candidate && purchasedCandidates?.includes(candidate?.id);
  const isBookmarked = !!candidate && bookmarkedCandidates?.includes(candidate?.id);

  if (!candidate) return null;

  // Purchased profiles already carry a formatted work arrangement/notice
  // string (workArrangement/notice) instead of the search dashboard's raw
  // jobType/availability codes — prefer those when present.
  const workMode = candidate?.workArrangement
    || (candidate?.jobType?.includes('remote') ? 'Remote' : 'On-site');
  const workType = candidate?.jobType
    ?.map((t) => jobTypeLabels?.[t])
    ?.find(Boolean) || 'Full-time';
  const availabilityLabel = candidate?.availability
    ? (availabilityLabels?.[candidate?.availability] || candidate?.availability)
    : candidate?.notice;
  const salary = salaryForView(candidate?.expectedSalary, salaryView);
  const isEducationObject = candidate?.education && typeof candidate?.education === 'object';

  return (
    <>
      <div
        className={`${styles.scrim} ${isOpen ? styles.show : ''} ${forceOverlay ? styles.forceOverlay : ''} ${isWidePush ? styles.pushed : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`${styles.drawer} ${isOpen ? styles.open : ''} ${isRevealed ? styles.revealed : ''} ${forceOverlay ? styles.forceOverlay : ''} ${side === 'left' ? styles.left : ''}`}
        aria-label="Candidate preview"
        aria-hidden={!isOpen}
      >
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          title="Close CV preview"
          aria-label="Close CV preview"
        >
          <Icon name="X" size={18} />
        </button>

        <div className={styles.body} ref={bodyRef}>
          <div className={`${styles.paper} ${restPhase !== 'ready' ? styles.paperFill : ''}`} aria-busy={!restShown}>
            <div className={styles.banner}>
              <Icon name="Lock" size={15} />
              <span>The candidate's <b>name, photo, contact info, and employers</b> stay hidden until you unlock them.</span>
            </div>

            <div className={styles.identity}>
              <div className={styles.photo}>
                {isRevealed && !hasPhoto(candidate?.avatar) ? (
                  <span className={styles.photoInitials} aria-hidden="true">{initialsOf(candidate?.name)}</span>
                ) : (
                  <Image src={candidate?.avatar} alt="" className={styles.photoImg} />
                )}
                <span className={styles.photoLock}>
                  <Icon name="Lock" size={22} color="#fff" />
                </span>
              </div>
              <div className={styles.identityText}>
                <div>
                  <span className={styles.nameAnon}>Candidate &middot; {candidateCode(candidate)}</span>
                  <span className={styles.nameReal}>{candidate?.name}</span>
                </div>
                <div className={styles.role}>
                  {/* "9 yrs" never splits over two lines (a no-break space). */}
                  {[candidate?.position, candidate?.experience && `${candidate?.experience}\u00A0yrs`]?.filter(Boolean)?.join(' · ')}
                </div>
                {/* A profile without a city shows no pin with nothing next to it. */}
                {(candidate?.locationFull || candidate?.location) && (
                  <div className={styles.loc}>
                    <Icon name="MapPin" size={14} />
                    <span>{candidate?.locationFull || candidate?.location}</span>
                  </div>
                )}
                <span className={styles.lockPill}>
                  <Icon name="Lock" size={13} />
                  Name and contact info unlock for {unlockCost} {unlockCost === 1 ? 'Credit' : 'Credits'}
                </span>
              </div>
            </div>

            <div className={styles.contactStrip}>
              <div className={styles.contactRow}>
                <Icon name="Mail" size={15} />
                {contact.email ? <span>{contact.email}</span> : notProvided}
              </div>
              <div className={styles.contactRow}>
                <Icon name="Phone" size={15} />
                {contact.phone ? <span>{contact.phone}</span> : notProvided}
              </div>
              <div className={styles.contactRow}>
                <Icon name="Linkedin" size={15} />
                {contact.linkedin ? <span>{contact.linkedin}</span> : notProvided}
              </div>
            </div>

            <div className={styles.sec}>
              <div className={styles.prefs}>
                <div className={styles.pref}>
                  <span className={styles.pl}>Work mode</span>
                  <span className={styles.pv}>{workMode}</span>
                </div>
                <div className={styles.pref}>
                  <span className={styles.pl}>Type</span>
                  <span className={styles.pv}>{workType}</span>
                </div>
                <div className={styles.pref}>
                  <span className={styles.pl}>Salary minimum ({basisWord(salary?.basis || salaryView.basis)})</span>
                  <span className={styles.pv}>
                    {salary ? `${formatSalaryAmount(salary)} / ${periodWord(salary.period, 'long')}` : '—'}
                  </span>
                </div>
                {availabilityLabel && (
                  <div className={styles.pref}>
                    <span className={styles.pl}>Availability</span>
                    <span className={styles.pv}>{availabilityLabel}</span>
                  </div>
                )}
              </div>
            </div>

            {hasText(candidate?.description) && (
              <div className={styles.sec}>
                <div className={styles.secHead}><b>Summary</b></div>
                {isRichText(candidate.description) ? (
                  // The CV editor's rich text, sanitized by the backend on save (as the jobs' descriptions).
                  <div className={`${styles.about} ${styles.aboutRich}`} dangerouslySetInnerHTML={{ __html: candidate.description }} />
                ) : (
                  <p className={styles.about}>{candidate.description}</p>
                )}
              </div>
            )}

            {!restShown && (
              // The rest of the sheet, empty until the CV comes; the loader or the error in its middle.
              <div className={styles.cvWait}>
                {restPhase === 'failed' && (
                  <div className={styles.cvFailed} role="alert">
                    <span>Couldn't load this CV.</span>
                    <button type="button" className={styles.cvRetry} onClick={onRetry}>Try again</button>
                  </div>
                )}
                {(restPhase === 'loading' || restPhase === 'leaving') && (
                  <div className={`${styles.cvLoader} ${restPhase === 'leaving' ? styles.cvLoaderOut : ''}`} role="status">
                    <span className={styles.cvRing} aria-hidden="true" />
                    <span className={styles.cvLoaderText}>Loading</span>
                  </div>
                )}
              </div>
            )}

            {restShown && (
              <div className={restPhase === 'reveal' ? styles.cvReveal : undefined}>
                {candidate?.experiences?.length > 0 && (
                  <div className={styles.sec}>
                    <div className={styles.secHead}><b>Experience</b></div>
                    {candidate.experiences.map((job) => (
                      <div className={styles.xp} key={job.id}>
                        <span className={styles.xpRole}>{job.role}</span>
                        <span className={styles.xpDate}>
                          {[monthYear(job.startDate), job.endDate ? monthYear(job.endDate) : 'Present'].filter(Boolean).join(' — ')}
                        </span>
                        <div className={styles.xpCo}>
                          {/* Striped bar until unlocked, the employer's name after. */}
                          <span className={styles.priv}>{isRevealed ? job.company : ''}</span>
                          {job.location ? ` · ${job.location}` : ''}
                        </div>
                        {hasText(job.description) && (
                          // Sanitized rich text (the backend's sanitizeRichText on save).
                          <div className={styles.xpDesc} dangerouslySetInnerHTML={{ __html: job.description }} />
                        )}
                        {job.tags?.length > 0 && (
                          <div className={styles.xpTags}>
                            {job.tags.map((tag) => (
                              <span key={tag} className={styles.tag}>{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {candidate?.education && (
                  <div className={styles.sec}>
                    <div className={styles.secHead}><b>Education</b></div>
                    {isEducationObject ? (
                      <div className={styles.edu}>
                        <div>
                          <div className={styles.eduName}>{candidate?.education?.degree}</div>
                          {candidate?.education?.institution && (
                            <div className={styles.eduSub}>{candidate?.education?.institution}</div>
                          )}
                        </div>
                        {candidate?.education?.year && (
                          <div className={styles.eduDate}>{candidate?.education?.year}</div>
                        )}
                      </div>
                    ) : (
                      <div className={styles.edu}>
                        <span className={styles.eduName}>{educationLabels?.[candidate?.education] || candidate?.education}</span>
                      </div>
                    )}
                  </div>
                )}

                {candidate?.skills?.length > 0 && (
                  <div className={styles.sec}>
                    <div className={styles.secHead}><b>Skills</b></div>
                    <div className={styles.skills}>
                      {candidate?.skills?.map((skill) => (
                        <span key={skill} className={styles.tag}>{skill}</span>
                      ))}
                    </div>
                  </div>
                )}

                {candidate?.languages?.length > 0 && (
                  <div className={styles.sec}>
                    <div className={styles.secHead}><b>Languages</b></div>
                    <div className={styles.langs}>
                      {candidate.languages.map((lang) => (
                        <div className={styles.lang} key={lang?.name}>
                          <span className={styles.ln}>{lang?.name}</span>
                          <span className={styles.lvwrap}>
                            <span className={styles.lv}>{lang?.level}</span>
                            {lang?.note && <span className={styles.lnote}><span className={styles.dot} />{lang.note}</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {variant === 'purchased' ? (
          <div className={styles.foot}>
            <a
              href={contact.email ? `mailto:${contact.email}` : undefined}
              aria-disabled={!contact.email}
              className={styles.mailBtn}
            >
              Send email
              <Icon name="Mail" size={18} />
            </a>
            <button type="button" className={styles.printBtn} onClick={() => onPrint(candidate)}>
              Print
              <Icon name="Printer" size={18} />
            </button>
          </div>
        ) : (
          <div className={styles.foot}>
            {showBookmark && (
              <button
                type="button"
                className={`${styles.bookmarkBtn} ${isBookmarked ? styles.on : ''}`}
                onClick={() => onBookmark(candidate?.id)}
                aria-label={isBookmarked ? 'Remove from bookmarks' : 'Bookmark candidate'}
                title={isBookmarked ? 'Remove from bookmarks' : 'Bookmark candidate'}
              >
                <Icon name="Bookmark" size={18} style={isBookmarked ? { fill: 'currentColor' } : undefined} />
                {isBookmarked && <UnsaveMark />}
              </button>
            )}
            {isRevealed ? (
              <button type="button" className={`${styles.unlockBtn} ${styles.unlockBtnDone}`} disabled>
                <Icon name="Unlock" size={18} />
                Unlocked
              </button>
            ) : (
              <button type="button" className={styles.unlockBtn} onClick={() => onUnlock(candidate?.id)}>
                <Icon name="Unlock" size={18} />
                Unlock · {unlockCost} {unlockCost === 1 ? 'Credit' : 'Credits'}
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
};

export default CandidatePreviewDrawer;
