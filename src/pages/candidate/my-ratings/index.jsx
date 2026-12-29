import { Fragment, useState, useRef, useCallback, useEffect, useLayoutEffect } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import Select from 'components/ui/Select';
import Skeleton, { Bone, BoneLines, BoneValue } from 'components/ui/Skeleton';
import ReportPanel from 'pages/company/company-profile-settings/components/ReportPanel';
import { REPLY_REPORT_REASONS } from 'utils/reviewRules';
import RatingStars, { StarDot, StarSolid, StarEmpty } from './components/RatingStars';
import RatingModal from './components/RatingModal';
import Toast from './components/Toast';
import { CATS, fmtDate, fmtDateTime, REJOINDER_MAX } from './utils';
import {
  getRated,
  getPending,
  createReview,
  updateReview,
  deleteReview,
  markNotContacted,
  addRejoinder,
  reportReply,
  ratedToFrontend,
  pendingToFrontend,
  ratingFormToPayload,
  errorText,
} from './ratingsApi';
import styles from './styles/myRatings.module.scss';

// My ratings, per the 2026-12-09 "My ratings" design (CandMyRatings): the
// three counts, the rules note, "To rate", "Coming up" and the candidate's own
// reviews, each with its company's reply and the candidate's one answer.

// How long a toast stays, and the undo window for delete, a little longer: the
// real DELETE call is scheduled for after the toast is gone, not fired
// immediately, so "Undo" is a genuine cancel rather than a decorative
// re-insert of already-deleted data.
const TOAST_MS = 4500;
const DELETE_GRACE_MS = 4800;

const SORT_OPTIONS = [
  { value: 'new', label: 'Newest' },
  { value: 'old', label: 'Oldest' },
  { value: 'high', label: 'Highest rated' },
  { value: 'low', label: 'Lowest rated' },
];

const SHOW_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'rec', label: 'Recommended' },
  { value: 'norec', label: 'Not recommended' },
];

// The trigger reads "Sort: Newest"; the list shows the plain options.
const toolLabel = (prefix) => (option, where) =>
  where === 'trigger' ? <>{prefix}: <strong>{option.label}</strong></> : option.label;

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const Logo = ({ row }) => (
  <span className={styles.logo} style={{ background: row.color }} aria-hidden="true">
    {row.company[0]}
  </span>
);

// The company hired the candidate: their review speaks from inside the company too.
const HiredTag = ({ ref }) => <span ref={ref} className={styles.hiredTag}>Hired</span>;

/** Industry · City · Role, with whatever follows them on the same line. */
const MetaLine = ({ row, children }) => (
  <p className={styles.meta}>
    {[row.industry, row.city, row.role].filter(Boolean).map((part, i) => (
      <Fragment key={i}>
        {i > 0 && <span className={styles.dot} aria-hidden="true">·</span>}
        {part}
      </Fragment>
    ))}
    {children}
  </p>
);

const PubChip = ({ pub }) => (
  <span className={styles.pubChip}>
    <StarDot />
    <strong>{pub.avg.toFixed(1)}</strong>
    company average
    <span className={styles.dot} aria-hidden="true">·</span>
    {plural(pub.count, 'rating', 'ratings')}
  </span>
);

const hasPub = (row) => row.pub?.count > 0;

// The design's filled circles beside "Salary minimum honored / not honored".
const CircleMark = ({ ok }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" className={ok ? styles.markOk : styles.markBad} />
    {ok ? (
      <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    )}
  </svg>
);

// The answer box grows with its text from 1 to 8 lines (21px each, 15px padding).
const ANSWER_MIN = 1 * 21 + 15;
const ANSWER_MAX = 8 * 21 + 15;

// The company's reply and the candidate's one answer, behind "Show comments",
// per the 2026-12-09 designs (CandMyRatings, CandReplyPending). Open from the
// start while the reply still waits for that answer.
const Thread = ({ rating, onRejoin, onReport }) => {
  const [open, setOpen] = useState(!!rating.canRejoin);
  const [reporting, setReporting] = useState(false);
  const [text, setText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const answerRef = useRef(null);

  useLayoutEffect(() => {
    const el = answerRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(ANSWER_MAX, Math.max(ANSWER_MIN, el.scrollHeight))}px`;
  }, [text, open]);

  if (!rating.reply) return null;

  const count = rating.rejoinder ? 2 : 1;
  const { rejoinderRemoved: gone, replyReportStatus } = rating;

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await onRejoin(text.trim());
    } catch (err) {
      setError(errorText(err, 'Could not send your answer — please try again.'));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={styles.threadToggle}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="MessageSquare" size={15} />
        {open ? 'Hide comments' : 'Show comments'}
        <span className={styles.threadCount}>{count}</span>
        {rating.canRejoin && (
          <span className={styles.awaitingChip}>
            <span className={styles.awaitingDot} aria-hidden="true" />
            Awaiting your answer
          </span>
        )}
        <Icon name="ChevronDown" size={13} strokeWidth={2.4} className={`${styles.threadChev} ${open ? styles.threadChevOpen : ''}`} />
      </button>

      {/* Always rendered, so it can slide open and shut; inert while shut. */}
      <div className={`${styles.threadWrap} ${open ? styles.threadWrapOpen : ''}`} inert={!open}>
        <div className={styles.threadInner}>
          <ContentSwap id={`${reporting}|${count}`} className={styles.thread}>
            <div className={styles.msg}>
              <div className={styles.msgHead}>
                <span className={styles.msgWho}>
                  <Icon name="Building2" size={14} />
                  Reply from {rating.company}
                </span>
                <span className={styles.msgDate}>{fmtDate(rating.reply.createdAt)}</span>
              </div>
              <p>{rating.reply.text}</p>
              {!rating.removed && !reporting && (
                <div className={styles.msgFoot}>
                  {replyReportStatus === 'OPEN' && <span><Icon name="Clock" size={13} />Reported · Talentmon is checking it</span>}
                  {replyReportStatus === 'KEPT' && <span><Icon name="ShieldCheck" size={13} />Checked by Talentmon · no rule broken</span>}
                  {!replyReportStatus && (
                    <button type="button" onClick={() => setReporting(true)} aria-label={`Report the reply from ${rating.company}`}>
                      <Icon name="Flag" size={13} />
                      Report
                    </button>
                  )}
                </div>
              )}
            </div>

            {reporting && (
              <div className={styles.reportBox}>
                <ReportPanel
                  title="Report the company’s reply"
                  reasons={REPLY_REPORT_REASONS}
                  placeholder="E.g. which part gives away who you are."
                  note="We check the text against the review rules, not who is right. A reply you disagree with stays up, but you can answer it."
                  error={errorText}
                  onSend={onReport}
                  onClose={() => setReporting(false)}
                />
              </div>
            )}

            {gone && (
              <div className={`${styles.msg} ${styles.msgOwn} ${styles.msgGone}`}>
                <div className={styles.msgHead}>
                  <span className={styles.msgWho}>
                    <RemovedFlag size={14} />
                    Talentmon removed your answer
                  </span>
                  <span className={styles.msgRule}>Rule broken: {gone.label.toLowerCase()}</span>
                </div>
                <p>{gone.text}</p>
                <span className={styles.msgNext}>
                  {gone.final ? 'It was your second one, so you can’t answer this reply again.' : 'Only you can see it now. You can write one new answer.'}
                </span>
              </div>
            )}

            {rating.rejoinder && (
              <div className={`${styles.msg} ${styles.msgOwn}`}>
                <div className={styles.msgHead}>
                  <span className={styles.msgWho}>
                    <Icon name="User" size={14} />
                    Your answer
                  </span>
                  <span className={styles.msgDate}>{fmtDate(rating.rejoinder.createdAt)}</span>
                </div>
                <p>{rating.rejoinder.text}</p>
              </div>
            )}

            {rating.canRejoin && (
              <div className={`${styles.msg} ${styles.msgOwn} ${styles.rejoinForm}`}>
                <div className={styles.msgHead}>
                  <label htmlFor={`rejoin-${rating.id}`} className={styles.msgWho}>
                    <Icon name="User" size={14} />
                    Answer the company
                  </label>
                  <span className={styles.rejoinPublic}>
                    <Icon name="Info" size={13} />
                    Public, like your review
                  </span>
                </div>
                <div className={styles.rejoinField}>
                  <textarea
                    ref={answerRef}
                    rows={1}
                    id={`rejoin-${rating.id}`}
                    value={text}
                    maxLength={REJOINDER_MAX}
                    onChange={(e) => { setText(e.target.value); setConfirming(false); }}
                    placeholder="Thank them, or add what they should know…"
                    disabled={busy}
                  />
                  <div className={styles.rejoinBar}>
                    <span className={styles.rejoinOnce}>
                      <Icon name="Lock" size={13} />
                      {gone ? 'This is your one new answer. It can’t be edited or deleted.' : 'You can answer once. It can’t be edited or deleted.'}
                    </span>
                    {confirming ? (
                      <span className={styles.rejoinConfirm}>
                        <button type="button" className={`${styles.btnGhost} ${styles.btnBar}`} onClick={() => setConfirming(false)} disabled={busy}>Back</button>
                        <button type="button" className={`${styles.btnGold} ${styles.btnBar}`} onClick={send} disabled={busy}>
                          {busy ? 'Sending…' : 'Yes, send it'}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`${styles.btnGold} ${styles.btnBar}`}
                        onClick={() => setConfirming(true)}
                        disabled={!text.trim()}
                      >
                        <Icon name="Send" size={14} strokeWidth={2.2} />
                        Send answer
                      </button>
                    )}
                  </div>
                </div>
                {error && <p className={styles.formError}>{error}</p>}
              </div>
            )}
          </ContentSwap>
        </div>
      </div>
    </>
  );
};

// When the review can be changed, under the "Edit rating" button's left
// (beside Delete on a removed review, whose button is in the red strip).
const editHint = (rating) => {
  if (rating.removed?.final) {
    return rating.canEdit
      ? { icon: 'Info', text: 'You can write a new review now' }
      : { icon: 'Lock', text: 'No rewrites left', locked: true };
  }
  if (rating.removed) return { icon: 'Info', text: '1 rewrite left' };
  if (rating.fixUntil) return { icon: 'Clock', text: <>You can edit until <strong>{fmtDateTime(rating.fixUntil)}</strong></> };
  if (rating.hiredUpdate) return { icon: 'Info', text: 'You were hired: you can update it now' };
  if (rating.canEdit) return { icon: 'Info', text: 'You can update it now, once a year' };
  return { icon: 'Lock', text: <>You can update it from <strong>{fmtDate(rating.updateFrom)}</strong></>, locked: true };
};

// The design's pennant for "Removed by Talentmon" (CandRemovedReview).
const RemovedFlag = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 21V4" />
    <path d="M5 4h11l-2 4 2 4H5" />
  </svg>
);

// The red strip on top of a review Talentmon removed, per the 2026-12-10
// "Removed review" design (CandRemovedReview): why, what happens now, and the
// one rewrite. Once that rewrite was removed too (`final`), a new review only
// from a year later.
const RemovedHead = ({ rating, onEdit }) => {
  const { final, label } = rating.removed;
  return (
    <div className={styles.removedHead}>
      <span className={styles.removedIcon} aria-hidden="true">
        <RemovedFlag size={18} />
      </span>
      <div className={styles.removedText}>
        <div className={styles.removedTitleRow}>
          <span className={styles.removedTitle}>{final ? 'Removed again by Talentmon' : 'Removed by Talentmon'}</span>
          <span className={styles.rulePill}>Rule broken: {label.toLowerCase()}</span>
        </div>
        <p className={styles.removedNote}>
          {!final && 'It isn’t shown on the company’s profile. You can rewrite it once. If the new version breaks a rule too, it stays removed for a year.'}
          {final && rating.canEdit && 'Your rewritten review broke a rule too, so it stayed off the company’s profile. You can write a new review now.'}
          {final && !rating.canEdit && (
            <>
              Your rewritten review broke a rule too, so it stays off the company’s profile. You can write a new review
              from <strong>{fmtDate(rating.updateFrom)}</strong>.
            </>
          )}
        </p>
      </div>
      {rating.canEdit && (
        <button type="button" className={styles.btnRewrite} onClick={onEdit}>
          <span className={styles.btnRewriteIcon} aria-hidden="true">
            <Icon name="Pencil" size={14} strokeWidth={2.2} />
          </span>
          {final ? 'Write new review' : 'Rewrite review'}
        </button>
      )}
    </div>
  );
};

// The review itself: company, stars, categories, pills, text and the exchange.
const RatedBody = ({ rating, onRejoin, onReport }) => {
  const removed = !!rating.removed;
  const paragraphs = (rating.review || '').split('\n').map((p) => p.trim()).filter(Boolean);
  const hasPills = rating.minPay !== null || rating.recommend !== null;
  const hasBody = hasPills || paragraphs.length > 0 || !!rating.reply;

  return (
    <>
      <div className={styles.rcTop}>
        <div className={styles.rcId}>
          <Logo row={rating} />
          <div className={styles.rcIdText}>
            <div className={styles.nameRow}>
              <h3 className={styles.rcName}>{rating.company}</h3>
              {rating.hired && <HiredTag />}
            </div>
            <MetaLine row={rating} />
            <div className={styles.rcPub}>
              {hasPub(rating) ? <PubChip pub={rating.pub} /> : <span className={styles.noRatings}>No public company ratings yet</span>}
            </div>
          </div>
        </div>

        <div className={styles.yourRating}>
          <div className={styles.yourRatingText}>
            <span className={`${styles.eyebrow} ${styles.eyebrowGold}`}>{removed ? 'Your rating · hidden' : 'Your rating'}</span>
            <span className={styles.score}>
              <span className={styles.scoreNum}>{rating.stars.toFixed(1)}</span>
              <span className={styles.scoreOf}>/5</span>
            </span>
          </div>
          <RatingStars value={rating.stars} size={19} />
        </div>
      </div>

      <div className={styles.rcCats}>
        {CATS.map((cat) => {
          const val = rating.cats[cat.key];
          return val ? (
            <div key={cat.key} className={styles.rcCat}>
              <div className={styles.rcCatHead}>
                <span className={styles.rcCatLabel}>{cat.label}</span>
                <span className={styles.rcCatScore}>{val.toFixed(1)}</span>
              </div>
              <RatingStars value={val} size={15} />
            </div>
          ) : (
            <div key={cat.key} className={`${styles.rcCat} ${styles.rcCatEmpty}`}>
              <span className={styles.rcCatLabel}>{cat.label}</span>
              <span className={styles.rcCatNone}>Not rated</span>
            </div>
          );
        })}
      </div>

      {hasBody && (
        <div className={styles.rcBody}>
          {hasPills && (
            <div className={styles.pills}>
              {rating.minPay === true && (
                <span className={`${styles.pill} ${styles.pillGreen}`}>
                  <CircleMark ok />
                  Salary minimum honored
                </span>
              )}
              {rating.minPay === false && (
                <>
                  <span className={`${styles.pill} ${styles.pillRed}`}>
                    <CircleMark ok={false} />
                    Salary minimum not honored
                  </span>
                  <span className={styles.capPill}>Rating capped at 3.0</span>
                </>
              )}
              {rating.recommend === true && (
                <span className={`${styles.pill} ${styles.pillGreen} ${styles.pillRec}`}>
                  <Icon name="ThumbsUp" size={14} />
                  Recommends
                </span>
              )}
              {rating.recommend === false && (
                <span className={`${styles.pill} ${styles.pillRed} ${styles.pillRec}`}>
                  <Icon name="ThumbsDown" size={14} />
                  Doesn’t recommend
                </span>
              )}
            </div>
          )}

          {paragraphs.map((p, i) => (
            <p key={i} className={styles.rcText}>{p}</p>
          ))}

          <Thread rating={rating} onRejoin={onRejoin} onReport={onReport} />
        </div>
      )}
    </>
  );
};

// Card for one review the candidate wrote. A removed one gets the red strip on
// top, and the review itself is greyed out under "Only you can see this".
const RatedCard = ({ rating, onEdit, onDelete, onRejoin, onReport }) => {
  const hint = editHint(rating);
  const { removed } = rating;

  return (
    <article className={styles.ratedCard}>
      {removed ? (
        <>
          <RemovedHead rating={rating} onEdit={onEdit} />
          <div className={styles.removedBody}>
            <span className={styles.onlyYou}>
              <Icon name="EyeOff" size={14} />
              Only you can see this
            </span>
            <div className={styles.dimmed}>
              <RatedBody rating={rating} onRejoin={onRejoin} onReport={onReport} />
            </div>
          </div>
        </>
      ) : (
        <RatedBody rating={rating} onRejoin={onRejoin} onReport={onReport} />
      )}

      <footer className={styles.rcFoot}>
        <span className={styles.footDates}>
          <span className={styles.footDate}>
            <Icon name="Calendar" size={14} />
            Rated {fmtDate(rating.createdAt)}
            {rating.revisedAt && ` · Updated ${fmtDate(rating.revisedAt)}`}
          </span>
          {removed && (
            <>
              <span className={styles.footSep} aria-hidden="true">·</span>
              <span className={`${styles.footDate} ${styles.footRemoved}`}>
                <RemovedFlag size={14} />
                Removed {fmtDate(removed.at)}
              </span>
            </>
          )}
        </span>
        <div className={styles.footActions}>
          <span className={`${styles.footHint} ${hint.locked ? styles.footHintLocked : ''}`}>
            <Icon name={hint.icon} size={14} />
            <span>{hint.text}</span>
          </span>
          {!removed && (
            <button
              type="button"
              className={styles.btnEdit}
              onClick={onEdit}
              disabled={!rating.canEdit}
              aria-label={rating.canEdit ? `Edit rating for ${rating.company}` : `Edit rating for ${rating.company} (available later)`}
            >
              <Icon name="Pencil" size={15} />
              Edit rating
            </button>
          )}
          <button
            type="button"
            className={styles.btnDelete}
            onClick={onDelete}
            aria-label={`Delete rating for ${rating.company}`}
            title="Delete rating"
          >
            <Icon name="Trash2" size={16} strokeWidth={1.9} />
          </button>
        </div>
      </footer>
    </article>
  );
};

/**
 * Which tags beside the company name move to the card's top edge, as badges:
 * a tag never drops under the name (user 2026-12-10). The chip goes first,
 * once name + chip + Hired don't fit on one line; Hired follows once even
 * name + Hired don't. Measured with the name on one line, wherever the tags
 * sit, so moving them can't flip the answer back. Exact widths, not the
 * rounded offsetWidth: a quarter pixel decides whether the row wraps.
 * `text` is what the fit depends on (the name and the tags' words).
 */
const useTagsOnEdge = (text) => {
  const rowRef = useRef(null);
  const nameRef = useRef(null);
  const chipRef = useRef(null);
  const hiredRef = useRef(null);
  const [edge, setEdge] = useState({ chip: false, hired: false });

  useLayoutEffect(() => {
    const row = rowRef.current;
    const name = nameRef.current;
    if (!row || !name) return undefined;

    const width = (el) => (el ? el.getBoundingClientRect().width : 0);
    const check = () => {
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const wrap = name.style.whiteSpace;
      name.style.whiteSpace = 'nowrap';
      const nameWidth = width(name);
      name.style.whiteSpace = wrap;
      const room = width(row);
      const hired = hiredRef.current ? gap + width(hiredRef.current) : 0;
      const chip = nameWidth + gap + width(chipRef.current) + hired > room;
      const hiredOut = chip && hired > 0 && nameWidth + hired > room;
      setEdge((prev) => (prev.chip === chip && prev.hired === hiredOut ? prev : { chip, hired: hiredOut }));
    };

    check();
    // The name grows once the web font loads.
    document.fonts?.ready.then(check);
    const observer = new ResizeObserver(check);
    observer.observe(row);
    return () => observer.disconnect();
  }, [text]);

  return { rowRef, nameRef, chipRef, hiredRef, edge };
};

// One company the candidate can rate now (or said never contacted them), per
// the 2026-12-10 design (CandMyRatings): a chip right after the name (user
// 2026-12-10, it was above it; the chip and Hired move to the card's top edge
// when they don't fit there), empty stars and the closing date on the right,
// then the button.
const PendingCard = ({ entry, onRate }) => {
  const notContacted = entry.state === 'notContacted';
  const chipText = notContacted ? 'Not contacted yet' : 'Ready to rate';
  const { rowRef, nameRef, chipRef, hiredRef, edge } = useTagsOnEdge(
    `${entry.company}|${chipText}|${entry.hired ? 'hired' : ''}`,
  );
  const chip = (
    <span ref={chipRef} className={`${styles.stateChip} ${notContacted ? styles.stateChipGrey : ''}`}>
      <span className={styles.stateDot} aria-hidden="true" />
      {chipText}
    </span>
  );
  const hired = entry.hired && <HiredTag ref={hiredRef} />;
  const onEdge = edge.chip || edge.hired;
  return (
    <div className={`${styles.rateCard} ${onEdge ? styles.rateCardEdge : ''}`}>
      <Logo row={entry} />
      <div className={styles.coMain}>
        <div ref={rowRef} className={styles.nameRow}>
          <h3 ref={nameRef} className={styles.coName}>{entry.company}</h3>
          {!edge.chip && chip}
          {!edge.hired && hired}
          {onEdge && (
            <div className={styles.edgeTags}>
              {edge.chip && chip}
              {edge.hired && hired}
            </div>
          )}
        </div>
        <MetaLine row={entry}>
          {!hasPub(entry) && (
            <span className={styles.metaFaint}>
              <span className={styles.dot} aria-hidden="true">·</span>
              No ratings yet, be the first
            </span>
          )}
        </MetaLine>
        {hasPub(entry) && (
          <div className={styles.coPub}>
            <PubChip pub={entry.pub} />
          </div>
        )}
      </div>
      <div className={styles.rateSide}>
        <span className={styles.emptyStars} aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => <StarEmpty key={n} />)}
        </span>
        <span className={styles.openUntil}>
          <Icon name="Clock" size={13} strokeWidth={2.1} />
          {entry.closesAt ? `Open until ${fmtDate(entry.closesAt)}` : 'Open now'}
        </span>
      </div>
      <button
        type="button"
        className={`${styles.btnGold} ${styles.btnRate}`}
        onClick={() => onRate(entry)}
        aria-label={`Rate ${entry.company}`}
      >
        <StarSolid />
        Rate company
      </button>
    </div>
  );
};

const DAY_MS = 24 * 60 * 60 * 1000;

// When the wait for "Coming up" began, for its progress bar: the unlock, 30
// days before the opening (backend review-rules.ts, REVIEW_OPENS_AFTER_DAYS),
// or a year before it after a deleted review (nextPostFrom).
const waitStart = (entry) => {
  const from = new Date(entry.availableFrom);
  if (entry.again) from.setFullYear(from.getFullYear() - 1);
  else from.setTime(from.getTime() - 30 * DAY_MS);
  return from;
};

// Calendar days from today to the opening day (10 Dec → 8 Jan = 29).
const daysLeft = (entry) => {
  const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((day(new Date(entry.availableFrom)) - day(new Date())) / DAY_MS));
};

// A company the candidate can rate later: when it opens and how far the wait has come.
const UpcomingCard = ({ entry }) => {
  const opens = new Date(entry.availableFrom).getTime();
  const start = waitStart(entry).getTime();
  const done = Math.min(100, Math.max(3, ((Date.now() - start) / (opens - start)) * 100));
  const left = daysLeft(entry);
  return (
    <div className={styles.laterCard}>
      <span className={styles.logoDim}>
        <Logo row={entry} />
      </span>
      <div className={styles.coMain}>
        <div className={styles.nameRow}>
          <h3 className={styles.coName}>{entry.company}</h3>
          {entry.hired && <HiredTag />}
        </div>
        <MetaLine row={entry} />
      </div>
      <div className={styles.laterSide}>
        <div className={styles.laterRow}>
          <span className={styles.laterOpens}>
            <Icon name="Calendar" size={14} />
            <span>
              Opens {entry.again ? 'again ' : ''}<strong>{fmtDate(entry.availableFrom)}</strong>
            </span>
          </span>
          <span className={styles.laterIn}>{left === 0 ? 'today' : left === 1 ? 'tomorrow' : `in ${left} days`}</span>
        </div>
        <span className={styles.laterBar} aria-hidden="true">
          <span style={{ width: `${done}%` }} />
        </span>
      </div>
    </div>
  );
};

// One count in the summary card; "Awaiting your rating" turns gold while there is one.
const Stat = ({ label, value, of, alert, ready }) => (
  <div className={`${styles.stat} ${alert ? styles.statAlert : ''}`}>
    <dt>{label}</dt>
    <dd>
      <BoneValue ready={ready} w={16} className={styles.statNum}>
        {value}
        {of && <span className={styles.statOf}>{of}</span>}
      </BoneValue>
      {alert && <span className={styles.statDot} aria-hidden="true" />}
    </dd>
  </div>
);

const SectionHead = ({ id, title, count, tight, children }) => (
  <div className={`${styles.secHead} ${tight ? styles.secHeadTight : ''}`}>
    <div className={styles.secTitleRow}>
      <h2 id={id} className={styles.secTitle}>{title}</h2>
      {count > 0 && <span className={styles.secCount}>{count}</span>}
    </div>
    {children}
  </div>
);

const RatingsLoading = () => (
  <Skeleton label="Loading your ratings…" className={styles.lists}>
    {[1, 2].map((n) => (
      <div key={n} className={styles.section}>
        <Bone w={150} h={22} r={8} />
        <div className={`${styles.ratedCard} ${styles.cardLoading}`}>
          <Bone w={56} h={56} r={16} />
          <BoneLines widths={['38%', '56%']} />
          <Bone w={132} h={42} r={11} />
        </div>
      </div>
    ))}
  </Skeleton>
);

const MyRatingsPage = () => {
  const [rated,   setRated]   = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed,  setFailed]  = useState(false);
  const [sortBy,  setSortBy]  = useState('new');
  const [filterBy,setFilterBy]= useState('all');
  const [modal,   setModal]   = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [toast,   setToast]   = useState({ msg: '', actionLabel: '', onAction: null });
  const toastTimer = useRef(null);
  const pendingDeletesRef = useRef(new Map());

  const loadPending = useCallback(
    () => getPending().then((rows) => setPending(rows.map(pendingToFrontend))).catch(() => {}),
    [],
  );

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([getRated(), getPending()])
      .then(([ratedRows, pendingRows]) => {
        setRated(ratedRows.map(ratedToFrontend));
        setPending(pendingRows.map(pendingToFrontend));
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const showToast = useCallback((msg, actionLabel = '', onAction = null) => {
    setToast({ msg, actionLabel, onAction });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast({ msg: '', actionLabel: '', onAction: null }),
      TOAST_MS
    );
  }, []);

  const openNewRating = (entry) => {
    setModal({
      company: entry,
      mode: 'new',
      ratingId: null,
      initialData: null,
      rulesNote: <>After saving, you can correct it for <strong>48 hours</strong> or until the company replies. After that, you can update it once a year.</>,
    });
  };

  const openEditRating = (rating) => {
    const rulesNote = rating.removed?.final
      ? 'A new review: it goes on the company’s profile, and the company can reply to it. You can update it once a year.'
      : rating.removed
        ? 'This is your one rewrite. It goes back on the company’s profile, and the company can reply to it. If it breaks a rule too, it’s removed for a year.'
      : rating.fixUntil
        ? <>Free correction until <strong>{fmtDateTime(rating.fixUntil)}</strong>. It doesn’t count as your yearly update.</>
        : rating.hiredUpdate
          ? 'They hired you, so you can update your review now: add what you know from inside. The company’s reply and your answer will be hidden, and the company can reply again.'
        : 'This is your yearly update. The company’s reply and your answer will be hidden, the review shows “Updated”, and the company can reply again. Your next update is possible in a year.';
    setModal({
      company: { companyId: rating.companyId, company: rating.company, industry: rating.industry, city: rating.city, color: rating.color, role: rating.role },
      mode: 'edit',
      ratingId: rating.id,
      initialData: { cats: rating.cats, minPay: rating.minPay, recommend: rating.recommend, review: rating.review },
      rulesNote,
    });
  };

  const handleModalSave = async ({ cats, minPay, recommend, review }) => {
    setSaving(true);
    try {
      if (modal.mode === 'edit') {
        const payload = ratingFormToPayload({ cats, minPay, recommend, review });
        const updated = await updateReview(modal.ratingId, payload);
        setRated(prev => prev.map(r => (r.id === modal.ratingId ? ratedToFrontend(updated) : r)));
        showToast(`Rating updated: ${modal.company.company}`);
      } else {
        // Ratings are anonymous — the company doesn't get the candidate's identity
        const payload = ratingFormToPayload({ companyId: modal.company.companyId, cats, minPay, recommend, review });
        const created = await createReview(payload);
        setPending(prev => prev.filter(p => p.key !== modal.company.key));
        setRated(prev => [ratedToFrontend(created), ...prev]);
        showToast(`Thanks! Your rating for ${modal.company.company} has been saved.`);
      }
      setModal(null);
    } catch (err) {
      showToast(errorText(err, 'Could not save rating — please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleNotContacted = async () => {
    setSaving(true);
    try {
      const entry = await markNotContacted(modal.company.companyId);
      if (entry) setPending(prev => prev.map(p => (p.key === entry.key ? pendingToFrontend(entry) : p)));
      showToast(`${modal.company.company} saved as not contacted yet.`);
      setModal(null);
    } catch (err) {
      showToast(errorText(err, 'Could not save — please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRejoin = async (ratingId, text) => {
    const updated = await addRejoinder(ratingId, text);
    setRated(prev => prev.map(r => (r.id === ratingId ? ratedToFrontend(updated) : r)));
    showToast('Your answer has been published.');
  };

  const handleReport = async (ratingId, reason, details) => {
    const updated = await reportReply(ratingId, reason, details);
    setRated(prev => prev.map(r => (r.id === ratingId ? ratedToFrontend(updated) : r)));
    showToast('Reported. We’ll tell you what we decide.');
  };

  const handleDelete = (rating) => {
    const idx = rated.findIndex(r => r.id === rating.id);
    if (idx === -1) return;
    setRated(prev => prev.filter(r => r.id !== rating.id));

    // The actual delete is scheduled, not fired immediately, so "Undo" can
    // still cancel it for real within the grace window.
    const timer = setTimeout(() => {
      pendingDeletesRef.current.delete(rating.id);
      deleteReview(rating.id)
        .then(loadPending)
        .catch(() => {
          setRated(prev => (prev.some(r => r.id === rating.id) ? prev : [...prev, rating]));
          showToast('Could not delete rating — please try again.');
        });
    }, DELETE_GRACE_MS);
    pendingDeletesRef.current.set(rating.id, timer);

    showToast(`Rating deleted. You can rate ${rating.company} again from ${fmtDate(rating.updateFrom)}.`, 'Undo', () => {
      clearTimeout(pendingDeletesRef.current.get(rating.id));
      pendingDeletesRef.current.delete(rating.id);
      setRated(prev => {
        const next = [...prev];
        next.splice(Math.min(idx, next.length), 0, rating);
        return next;
      });
    });
  };

  const toRate = pending.filter(p => p.state !== 'upcoming');
  const upcoming = pending.filter(p => p.state === 'upcoming');
  const visibleRated = rated.filter(r => !r.removed);

  // Stats
  const avgRating = visibleRated.length
    ? Math.round(visibleRated.reduce((a, r) => a + r.stars, 0) / visibleRated.length * 10) / 10
    : 0;

  // Filtered and sorted ratings
  const sortDate = (r) => r.revisedAt || r.createdAt;
  const displayedRated = (() => {
    let list = rated.slice();
    if (filterBy === 'rec')   list = list.filter(r => r.recommend === true);
    if (filterBy === 'norec') list = list.filter(r => r.recommend === false);
    list.sort((a, b) => {
      if (sortBy === 'new')  return sortDate(b).localeCompare(sortDate(a));
      if (sortBy === 'old')  return sortDate(a).localeCompare(sortDate(b));
      return sortBy === 'high' ? b.stars - a.stars : a.stars - b.stars;
    });
    return list;
  })();

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1 id="mr-title" className={styles.pageTitle}>My ratings</h1>

        {/* The 2026-12-10 design's summary card: intro and counts, the rules below. */}
        <section className={styles.summary} aria-labelledby="mr-title">
          <div className={styles.summaryTop}>
            <p className={styles.summaryText}>
              <span>Rate the companies that unlocked your profile.</span>{' '}
              <span>Your ratings help other candidates choose well.</span>
            </p>
            <dl className={styles.stats}>
              <Stat ready={!loading} label="Reviews written" value={failed ? '—' : visibleRated.length} />
              <Stat ready={!loading} label="Average you gave" value={avgRating ? avgRating.toFixed(1) : '—'} of={avgRating ? '/5' : null} />
              <Stat ready={!loading} label="Awaiting your rating" value={failed ? '—' : toRate.length} alert={toRate.length > 0} />
            </dl>
          </div>
          <div className={styles.note} role="note">
            <span className={styles.noteIcon} aria-hidden="true">
              <Icon name="Lock" size={15} strokeWidth={2.1} />
            </span>
            <p>
              You can rate a company <strong>30 days after it unlocks your profile</strong>, or as soon as it marks you
              as hired. Ratings are <strong>anonymous</strong>. The company can reply once, and you can answer once.
            </p>
          </div>
        </section>

        <ContentSwap id={failed ? 'failed' : 'ratings'} fallback={<RatingsLoading />}>
        {loading ? null : failed ? (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>Couldn’t load your ratings</h2>
            <p className={styles.emptyText}>Check your connection and try again.</p>
            <button type="button" className={styles.btnGhost} onClick={load}>Try again</button>
          </div>
        ) : (
        <LiveList className={styles.lists}>
        {toRate.length > 0 && (
          <LiveList as="section" className={styles.section} aria-labelledby="sec-pending">
            <SectionHead id="sec-pending" title="To rate" count={toRate.length} tight />
            {toRate.map(entry => (
              <PendingCard key={entry.key} entry={entry} onRate={openNewRating} />
            ))}
          </LiveList>
        )}

        {upcoming.length > 0 && (
          <LiveList as="section" className={styles.section} aria-labelledby="sec-upcoming">
            <SectionHead id="sec-upcoming" title="Coming up" count={upcoming.length} tight />
            {upcoming.map(entry => <UpcomingCard key={entry.key} entry={entry} />)}
          </LiveList>
        )}

        <section className={styles.section} aria-labelledby="sec-rated">
          <SectionHead
            id="sec-rated"
            title="Your reviews"
            count={rated.length}
          >
            {rated.length > 0 && (
              <div className={styles.secTools}>
                <Select
                  className={styles.toolSelect}
                  value={sortBy}
                  onChange={setSortBy}
                  aria-label="Sort ratings"
                  options={SORT_OPTIONS}
                  renderLabel={toolLabel('Sort')}
                  fitOptions
                />
                <Select
                  className={styles.toolSelect}
                  value={filterBy}
                  onChange={setFilterBy}
                  aria-label="Filter ratings"
                  options={SHOW_OPTIONS}
                  renderLabel={toolLabel('Show')}
                  fitOptions
                />
              </div>
            )}
          </SectionHead>

          <ContentSwap id={rated.length === 0 ? 'empty' : `${sortBy}|${filterBy}|${displayedRated.length > 0}`}>
          {rated.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <Icon name="Star" size={26} />
              </div>
              <h3 className={styles.emptyTitle}>No reviews yet</h3>
              <p className={styles.emptyText}>
                {toRate.length > 0
                  ? 'Rate a company above and your review will appear here.'
                  : upcoming.length > 0
                    ? 'Your reviews will appear here once you can rate the companies above.'
                    : 'No company has unlocked your profile yet. When one does, it will appear above with the date you can rate it.'}
              </p>
            </div>
          ) : displayedRated.length === 0 ? (
            <div className={styles.empty}>
              <h3 className={styles.emptyTitle}>No results for this filter</h3>
              <p className={styles.emptyText}>Change the filter to see other ratings.</p>
              <button type="button" className={styles.btnGhost} onClick={() => setFilterBy('all')}>
                Show all
              </button>
            </div>
          ) : (
            <LiveList className={styles.reviews}>
              {displayedRated.map(rating => (
                <RatedCard
                  key={rating.id}
                  rating={rating}
                  onEdit={() => openEditRating(rating)}
                  onDelete={() => handleDelete(rating)}
                  onRejoin={(text) => handleRejoin(rating.id, text)}
                  onReport={(reason, details) => handleReport(rating.id, reason, details)}
                />
              ))}
            </LiveList>
          )}
          </ContentSwap>
        </section>
        </LiveList>
        )}
        </ContentSwap>
      </main>

      {/* Rating / edit modal */}
      {modal && (
        <RatingModal
          company={modal.company}
          mode={modal.mode}
          initialData={modal.initialData}
          rulesNote={modal.rulesNote}
          onSave={handleModalSave}
          onNotContacted={handleNotContacted}
          onClose={() => setModal(null)}
          saving={saving}
        />
      )}

      {/* Toast with undo option */}
      <Toast
        msg={toast.msg}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        onDismiss={() => setToast({ msg: '', actionLabel: '', onAction: null })}
      />
    </div>
  );
};

export default MyRatingsPage;
