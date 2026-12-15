import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { hasPhoto, initialsOf } from 'utils/personInitials';
import { availabilityLabels, jobTypeLabels } from '../utils/cvHelpers';
import { basisWord, formatSalaryAmount, periodWord, salaryForView, useSalaryView } from 'lib/salaryView';
import {
  CvBanner,
  CvHeader,
  CvPrefs,
  CvSection,
  CvSheet,
  contactGroups,
  unlockText
} from '../../../candidate/candidate-profile/cv/CvParts';
import CvSections, { CvText } from '../../../candidate/candidate-profile/cv/CvSections';
import styles from '../styles/drawer.module.scss';
import { UnsaveMark } from './CandidateCardParts';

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

  // Only what the candidate actually entered: a contact they didn't give isn't shown.
  const contact = {
    email: candidate?.email,
    phone: candidate?.phone,
    linkedin: candidate?.linkedin
  };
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
  // The notice as the candidate gave it ("6 weeks"); older data only has the bucket.
  const availabilityLabel = candidate?.noticeText
    || candidate?.notice
    || (candidate?.availability && (availabilityLabels?.[candidate?.availability] || candidate?.availability));
  // The salary in the company's view (Salary filter: net or gross, month or year); a click on it
  // shows the other basis, when the candidate gave both.
  const salaryOptions = [salaryView.basis, salaryView.basis === 'GROSS' ? 'NET' : 'GROSS']
    .map((basis) => salaryForView(candidate?.expectedSalary, { ...salaryView, basis }))
    .filter((salary, i, all) => salary && all.findIndex((other) => other?.basis === salary.basis) === i)
    .map((salary) => ({
      value: formatSalaryAmount(salary),
      unit: `${basisWord(salary.basis)} / ${periodWord(salary.period, 'long')}`,
      basis: basisWord(salary.basis)
    }));
  const prefs = [
    { label: 'Work mode', value: workMode },
    { label: 'Type', value: workType },
    {
      label: 'Salary minimum',
      options: salaryOptions.length ? salaryOptions : [{ value: '—' }],
      gold: true
    },
    availabilityLabel && { label: 'Availability', value: availabilityLabel }
  ].filter(Boolean);
  // The work preferences and the Summary are always on top; the other sections follow in the
  // candidate's order.
  const restSections = (candidate?.cvSections || []).filter((sec) => sec.type !== 'preferences' && sec.type !== 'summary');
  // The Summary under the candidate's own name for it.
  const summaryTitle = candidate?.cvSections?.find((sec) => sec.type === 'summary')?.title || 'Summary';

  return (
    <>
      <div
        className={`${styles.scrim} ${isOpen ? styles.show : ''} ${forceOverlay ? styles.forceOverlay : ''} ${isWidePush ? styles.pushed : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`${styles.drawer} ${isOpen ? styles.open : ''} ${forceOverlay ? styles.forceOverlay : ''} ${side === 'left' ? styles.left : ''}`}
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
          <div className={`${styles.paper} ${restPhase !== 'ready' ? styles.paperFill : ''}`}>
            <CvSheet card fit={788} className={styles.cv} aria-busy={!restShown}>
              {!isRevealed && (
                <CvBanner>
                  The candidate&apos;s <strong>name, photo, contact info and employers</strong> stay hidden until you unlock them.
                </CvBanner>
              )}

              <CvHeader
                anonymous={!isRevealed}
                photo={hasPhoto(candidate?.avatar) ? candidate.avatar : null}
                initials={initialsOf(candidate?.name)}
                name={candidate?.name}
                role={candidate?.position}
                years={candidate?.experience}
                location={candidate?.locationFull || candidate?.location}
                contacts={contactGroups(contact)}
                lockText={unlockText(unlockCost)}
              />

              {/* A new candidate starts on the company's own view of the salary. */}
              <CvPrefs key={candidate?.id} items={prefs} />

              {hasText(candidate?.description) && (
                <CvSection title={summaryTitle}>
                  <CvText html={candidate.description} />
                </CvSection>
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
                <div className={`${styles.cvRest} ${restPhase === 'reveal' ? styles.cvReveal : ''}`}>
                  {/* Everything else, in the order the candidate gave it in the CV editor. */}
                  <CvSections sections={restSections} anonymous={!isRevealed} />
                </div>
              )}
            </CvSheet>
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
