import { useState, useRef, useCallback, useEffect } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import Stars from './components/Stars';
import RatingModal from './components/RatingModal';
import Toast from './components/Toast';
import { ratedCats, fmtDate, fmtDateTime, REJOINDER_MAX } from './utils';
import {
  getRated,
  getPending,
  createReview,
  updateReview,
  deleteReview,
  markNotContacted,
  addRejoinder,
  ratedToFrontend,
  pendingToFrontend,
  ratingFormToPayload,
  errorText,
} from './ratingsApi';
import styles from './styles/myRatings.module.scss';

// Undo window for delete: matches the toast's own visible+fade duration
// (Toast.jsx: 4500ms visible + 300ms fade) - the real DELETE call is
// scheduled for after this window, not fired immediately, so "Undo" is a
// genuine cancel rather than a decorative re-insert of already-deleted data.
const DELETE_GRACE_MS = 4800;

// Small filled star for the pub-chip (Lucide Star is outline, we use a custom one)
const StarFill = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <path d="M12 2.4l2.9 6 6.5.6-4.9 4.3 1.5 6.4L12 16.9 6 20.7l1.5-6.4L2.6 9l6.5-.6z" />
  </svg>
);

const PubChip = ({ pub }) => {
  if (!pub) return null;
  return (
    <span className={styles.pubChip}>
      <StarFill />
      Company average <b>{pub.avg.toFixed(1)}</b> · {pub.count} {pub.count === 1 ? 'rating' : 'ratings'}
    </span>
  );
};

// The company hired the candidate: their review speaks from inside the company too.
const HiredTag = () => <span className={`${styles.kindTag} ${styles.hiredTag}`}>Hired</span>;

const metaLine = (row, rolePrefix = '') =>
  [row.industry, row.city].filter(Boolean).join(' · ') + (row.role ? ` · ${rolePrefix}${row.role}` : '');

// The company's reply and the candidate's one answer to it.
const Exchange = ({ rating, onRejoin }) => {
  const [text, setText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!rating.reply) return null;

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
    <div className={styles.exchange}>
      <div className={styles.replyBox}>
        <div className={styles.replyHead}>
          <Icon name="Building2" size={14} />
          Reply from {rating.company}
          <span>{fmtDate(rating.reply.createdAt)}</span>
        </div>
        <p>{rating.reply.text}</p>
      </div>
      {rating.rejoinder && (
        <div className={`${styles.replyBox} ${styles.replyBoxOwn}`}>
          <div className={styles.replyHead}>
            <Icon name="User" size={14} />
            Your answer
            <span>{fmtDate(rating.rejoinder.createdAt)}</span>
          </div>
          <p>{rating.rejoinder.text}</p>
        </div>
      )}
      {rating.canRejoin && (
        <div className={styles.rejoinForm}>
          <label htmlFor={`rejoin-${rating.id}`}>Answer the company</label>
          <textarea
            id={`rejoin-${rating.id}`}
            value={text}
            maxLength={REJOINDER_MAX}
            onChange={(e) => { setText(e.target.value); setConfirming(false); }}
            placeholder="Your answer is public, like your review."
            disabled={busy}
          />
          <div className={styles.rejoinFoot}>
            <span>You can answer once. It can’t be edited or deleted.</span>
            {confirming ? (
              <span className={styles.rejoinConfirm}>
                <button type="button" className={styles.btnGhost} onClick={() => setConfirming(false)} disabled={busy}>Back</button>
                <button type="button" className={styles.btnGold} onClick={send} disabled={busy}>
                  {busy ? 'Sending…' : 'Yes, send it'}
                </button>
              </span>
            ) : (
              <button
                type="button"
                className={`${styles.btnGold} ${styles.btnSm}`}
                onClick={() => setConfirming(true)}
                disabled={!text.trim()}
              >
                <Icon name="Send" size={14} />
                Send answer
              </button>
            )}
          </div>
          {error && <p className={styles.formError}>{error}</p>}
        </div>
      )}
    </div>
  );
};

// Card for one review the candidate wrote
const RatedCard = ({ rating, onEdit, onDelete, onRejoin }) => {
  const editHint = rating.removed
    ? 'Rewrite this review'
    : rating.fixUntil
      ? `Correct it until ${fmtDateTime(rating.fixUntil)}`
      : rating.hiredUpdate
        ? 'You were hired: you can update it now'
        : rating.canEdit
          ? 'Update this review (once a year)'
          : `You can update it from ${fmtDate(rating.updateFrom)}`;

  return (
    <article className={`${styles.ratedCard} ${rating.removed ? styles.ratedCardRemoved : ''}`}>
      {/* Top row: logo + info + rating */}
      <div className={styles.rcTop}>
        <span className={styles.logo} style={{ background: rating.color }}>
          {rating.company[0]}
        </span>
        <div className={styles.rcId}>
          <div className={styles.rcName}>{rating.company}</div>
          <div className={styles.rcMeta}>{metaLine(rating)}</div>
          <div className={styles.rcPubRow}>
            {rating.hired && <HiredTag />}
            <PubChip pub={rating.pub} />
          </div>
        </div>
        <div className={styles.rcOverall}>
          <span className={styles.rcOverallLabel}>Your rating</span>
          <span className={styles.rcOverallScore}>{rating.stars.toFixed(1)}</span>
          <Stars value={rating.stars} size="md" />
        </div>
      </div>

      {rating.removed && (
        <div className={styles.removedBanner} role="note">
          <Icon name="ShieldAlert" size={16} />
          <span>
            <b>Removed by Talentmon</b> — it broke a review rule ({rating.removed.label}). It isn’t shown on the company’s
            profile. You can rewrite it.
          </span>
        </div>
      )}

      {/* Categories */}
      <div className={styles.rcCats}>
        {ratedCats(rating.cats).map((cat) => (
          <div key={cat.key} className={styles.rcCat}>
            <span className={styles.rcCatLabel}>{cat.label}</span>
            <Stars value={rating.cats[cat.key] ?? 0} size="sm" />
          </div>
        ))}
      </div>

      {/* Salary minimum */}
      {rating.minPay !== null && (
        <div className={styles.minPayRow}>
          <span
            className={`${styles.minPayIcon} ${rating.minPay ? styles.minPayIconOk : styles.minPayIconBad}`}
            aria-hidden="true"
          >
            <Icon name={rating.minPay ? 'Check' : 'X'} size={10} />
          </span>
          <span>
            Salary minimum from profile:{' '}
            <strong>{rating.minPay ? 'honored' : 'not honored'}</strong>
          </span>
          {rating.minPay === false && (
            <em className={styles.minPayCap}>rating capped at max 3.0</em>
          )}
        </div>
      )}

      {/* Comment */}
      {rating.review && (
        <div className={styles.rcReview}>{rating.review}</div>
      )}

      <Exchange rating={rating} onRejoin={onRejoin} />

      {/* Footer: dates + recommendation + buttons */}
      <div className={styles.rcFoot}>
        <span className={styles.rcDate}>
          Rated {fmtDate(rating.createdAt)}
          {rating.revisedAt && ` · Updated ${fmtDate(rating.revisedAt)}`}
        </span>

        {rating.recommend === true && (
          <span className={`${styles.rec} ${styles.recYes}`}>
            <Icon name="ThumbsUp" size={14} />
            Recommend
          </span>
        )}
        {rating.recommend === false && (
          <span className={`${styles.rec} ${styles.recNo}`}>
            <Icon name="ThumbsDown" size={14} />
            Don’t recommend
          </span>
        )}

        <div className={styles.rcActions}>
          <span className={styles.rcEditHint}>{editHint}</span>
          <button
            className={styles.iconBtn}
            onClick={onEdit}
            disabled={!rating.canEdit}
            aria-label={`Edit rating for ${rating.company}`}
            title={editHint}
          >
            <Icon name="Pencil" size={17} />
          </button>
          <button
            className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
            onClick={onDelete}
            aria-label={`Delete rating for ${rating.company}`}
            title="Delete"
          >
            <Icon name="Trash2" size={17} />
          </button>
        </div>
      </div>
    </article>
  );
};

// One company the candidate can rate now (or said never contacted them)
const PendingCard = ({ entry, onRate }) => {
  const notContacted = entry.state === 'notContacted';
  return (
    <div className={styles.pendingCard}>
      <span className={styles.logo} style={{ background: entry.color }}>
        {entry.company[0]}
      </span>
      <div className={styles.pendingMain}>
        <div className={styles.pendingName}>{entry.company}</div>
        <div className={styles.pendingMeta}>{metaLine(entry, 'position: ')}</div>
        <div className={styles.pendingBottom}>
          {entry.hired && <HiredTag />}
          <PubChip pub={entry.pub} />
        </div>
      </div>
      {notContacted ? (
        <span className={`${styles.chip} ${styles.chipGrey}`}>
          <Icon name="PhoneOff" size={13} />
          Not contacted yet
        </span>
      ) : (
        <span className={`${styles.chip} ${styles.chipGreen}`} title={entry.closesAt ? `You can rate them until ${fmtDate(entry.closesAt)}` : undefined}>
          <Icon name="CheckCircle2" size={13} />
          {entry.closesAt ? `Open until ${fmtDate(entry.closesAt)}` : 'Open'}
        </span>
      )}
      <button
        className={`${styles.btnGold} ${styles.btnSm}`}
        onClick={() => onRate(entry)}
        aria-label={`Rate ${entry.company}`}
      >
        <Icon name="Star" size={15} />
        {notContacted ? 'Rate now' : 'Rate'}
      </button>
    </div>
  );
};

// A company the candidate can rate later: "You can rate … from <date>"
const UpcomingCard = ({ entry }) => (
  <div className={`${styles.pendingCard} ${styles.pendingCardLater}`}>
    <span className={styles.logo} style={{ background: entry.color }}>
      {entry.company[0]}
    </span>
    <div className={styles.pendingMain}>
      <div className={styles.pendingName}>{entry.company}</div>
      <div className={styles.pendingMeta}>{metaLine(entry, 'position: ')}</div>
      {entry.hired && (
        <div className={styles.pendingBottom}>
          <HiredTag />
        </div>
      )}
    </div>
    <span className={styles.laterText}>
      <Icon name="CalendarClock" size={15} />
      <span>
        You can {entry.again ? 'rate them again' : `rate ${entry.company}`} from <b>{fmtDate(entry.availableFrom)}</b>
      </span>
    </span>
  </div>
);

const MyRatingsPage = () => {
  const [rated,   setRated]   = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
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

  useEffect(() => {
    Promise.all([getRated(), getPending()])
      .then(([ratedRows, pendingRows]) => {
        setRated(ratedRows.map(ratedToFrontend));
        setPending(pendingRows.map(pendingToFrontend));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const showToast = useCallback((msg, actionLabel = '', onAction = null) => {
    setToast({ msg, actionLabel, onAction });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast({ msg: '', actionLabel: '', onAction: null }),
      4800
    );
  }, []);

  const openNewRating = (entry) => {
    setModal({
      company: entry,
      mode: 'new',
      ratingId: null,
      initialData: null,
      rulesNote: 'After saving, you can correct it for 48 hours (until the company replies). Then you can update it once a year.',
    });
  };

  const openEditRating = (rating) => {
    const rulesNote = rating.removed
      ? 'Your rewritten review goes back on the company’s profile, and the company can reply to it.'
      : rating.fixUntil
        ? `Free correction until ${fmtDateTime(rating.fixUntil)}. It doesn’t count as your yearly update.`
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
        <div className={styles.inner}>

          {/* Title */}
          <div className={styles.pageHead}>
            <h1 className={styles.pageTitle}>My Ratings</h1>
            <p className={styles.pageSub}>
              Rate the companies that unlocked your profile. Your ratings help other candidates.
            </p>
          </div>

          {/* Stats */}
          <div className={styles.stats}>
            <div className={styles.stat}>
              <div className={styles.statNum}>{visibleRated.length}</div>
              <div className={styles.statLabel}>Reviews written</div>
            </div>
            <div className={styles.stat}>
              <div className={styles.statNum}>
                {avgRating ? avgRating.toFixed(1) : '—'}
                {avgRating > 0 && <span className={styles.statNumSmall}>/ 5</span>}
              </div>
              <div className={styles.statLabel}>Average rating given</div>
            </div>
            <div className={styles.stat}>
              <div className={styles.statNum}>{toRate.length}</div>
              <div className={styles.statLabel}>Awaiting your rating</div>
            </div>
          </div>

          {/* Info note */}
          <div className={styles.note} role="note">
            <span className={styles.noteIcon} aria-hidden="true">
              <Icon name="Lock" size={18} />
            </span>
            <span>
              You can rate a company that unlocked your profile <b>30 days after the unlock</b>, or as soon as it marks
              you as hired. Your ratings are <b>anonymous</b> — the company can’t see who rated them, but it can reply
              once, and you can answer once.
            </span>
          </div>

          {/* Section: To rate */}
          {toRate.length > 0 && (
            <section aria-labelledby="sec-pending">
              <div className={styles.secHead}>
                <h2 id="sec-pending" className={styles.secTitle}>To rate</h2>
                <span className={styles.secCount}>
                  {toRate.length} {toRate.length === 1 ? 'company' : 'companies'}
                </span>
              </div>
              <div className={styles.pendingList}>
                {toRate.map(entry => (
                  <PendingCard key={entry.key} entry={entry} onRate={openNewRating} />
                ))}
              </div>
            </section>
          )}

          {/* Section: Coming up */}
          {upcoming.length > 0 && (
            <section aria-labelledby="sec-upcoming">
              <div className={styles.secHead}>
                <h2 id="sec-upcoming" className={styles.secTitle}>Coming up</h2>
                <span className={styles.secCount}>
                  {upcoming.length} {upcoming.length === 1 ? 'company' : 'companies'}
                </span>
              </div>
              <div className={styles.pendingList}>
                {upcoming.map(entry => <UpcomingCard key={entry.key} entry={entry} />)}
              </div>
            </section>
          )}

          {/* Section: Your reviews */}
          <section aria-labelledby="sec-rated">
            <div className={styles.secHead}>
              <h2 id="sec-rated" className={styles.secTitle}>Your reviews</h2>
              {rated.length > 0 && (
                <span className={styles.secCount}>
                  {rated.length} {rated.length === 1 ? 'review' : 'reviews'}
                </span>
              )}

              {/* Toolbar — sort + filter */}
              {rated.length > 0 && (
                <div className={styles.secTools}>
                  <label className={styles.toolLabel}>
                    Sort
                    <Select
                      value={sortBy}
                      onChange={setSortBy}
                      aria-label="Sort ratings"
                      options={[
                        { value: 'new', label: 'Newest' },
                        { value: 'old', label: 'Oldest' },
                        { value: 'high', label: 'Highest rated' },
                        { value: 'low', label: 'Lowest rated' },
                      ]}
                    />
                  </label>
                  <label className={styles.toolLabel}>
                    Show
                    <Select
                      value={filterBy}
                      onChange={setFilterBy}
                      aria-label="Filter ratings"
                      options={[
                        { value: 'all', label: 'All' },
                        { value: 'rec', label: 'Recommended' },
                        { value: 'norec', label: 'Not recommended' },
                      ]}
                    />
                  </label>
                </div>
              )}
            </div>

            <div className={styles.ratedList}>
              {loading ? null : rated.length === 0 ? (
                <div className={styles.empty}>
                  <div className={styles.emptyIcon}>
                    <Icon name="Star" size={28} />
                  </div>
                  <h3 className={styles.emptyTitle}>No ratings yet</h3>
                  <p className={styles.emptyText}>
                    When a company unlocks your profile, it shows up here with the date from which you can rate it.
                  </p>
                </div>
              ) : displayedRated.length === 0 ? (
                <div className={styles.empty}>
                  <h3 className={styles.emptyTitle}>No results for this filter</h3>
                  <p className={styles.emptyText}>Change the filter to see other ratings.</p>
                  <button className={styles.btnGhost} onClick={() => setFilterBy('all')}>
                    Show all
                  </button>
                </div>
              ) : (
                displayedRated.map(rating => (
                  <RatedCard
                    key={rating.id}
                    rating={rating}
                    onEdit={() => openEditRating(rating)}
                    onDelete={() => handleDelete(rating)}
                    onRejoin={(text) => handleRejoin(rating.id, text)}
                  />
                ))
              )}
            </div>
          </section>

        </div>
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
