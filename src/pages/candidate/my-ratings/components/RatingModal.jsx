import { useState, useEffect, useRef } from 'react';
import Icon from 'components/AppIcon';
import StarInput from './StarInput';
import Stars from './Stars';
import { CATS, calcStars, COMMENT_MAX } from '../utils';
import styles from '../styles/myRatings.module.scss';

const EMPTY_CATS = { process: 0, comms: 0, culture: 0, benefits: 0 };

// Writing or changing the one review of a company. A new review starts with
// "Did <company> contact you?": No saves "Not contacted" (no stars, nothing
// public). Benefits are optional; the stars are the average of what was rated.
const RatingModal = ({ company, mode, initialData, rulesNote, onSave, onNotContacted, onClose, saving = false }) => {
  const isEdit = mode === 'edit';
  const asksContact = !isEdit;
  const [contacted, setContacted] = useState(asksContact ? (company.state === 'notContacted' ? true : null) : true);
  const [cats, setCats] = useState(isEdit && initialData ? { ...EMPTY_CATS, ...initialData.cats, benefits: initialData.cats.benefits || 0 } : EMPTY_CATS);
  const [minPay, setMinPay] = useState(isEdit && initialData ? initialData.minPay : null);
  const [recommend, setRecommend] = useState(isEdit && initialData ? initialData.recommend : null);
  const [review, setReview] = useState(isEdit && initialData ? (initialData.review ?? '') : '');

  const stars = calcStars(cats, minPay);
  const isComplete = CATS.every((c) => c.optional || cats[c.key] > 0) && minPay !== null;
  const overlayRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose();
  };

  const setCat = (key, val) => setCats((prev) => ({ ...prev, [key]: val }));
  const toggleMinPay = (val) => setMinPay((prev) => (prev === val ? null : val));
  const toggleRecommend = (val) => setRecommend((prev) => (prev === val ? null : val));

  const handleSave = () => {
    if (saving) return;
    if (contacted === false) {
      onNotContacted();
      return;
    }
    if (!isComplete) return;
    onSave({ cats, minPay, recommend, review });
  };

  const showForm = contacted === true;

  return (
    <div
      className={styles.modalOverlay}
      ref={overlayRef}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rm-title"
    >
      <div className={styles.modal}>
        <button className={styles.modalClose} onClick={onClose} aria-label="Close modal">
          <Icon name="X" size={19} />
        </button>

        {/* Company header */}
        <div className={styles.modalHead}>
          <span className={`${styles.logo} ${styles.logoLg}`} style={{ background: company.color }}>
            {company.company[0]}
          </span>
          <div>
            <h2 id="rm-title" className={styles.modalTitle}>
              {isEdit ? 'Edit rating' : 'Rate'} — {company.company}
            </h2>
          </div>
        </div>
        <div className={styles.modalSub}>
          {[company.industry, company.city, company.role].filter(Boolean).join(' · ')}
        </div>

        {/* Did they get in touch at all? */}
        {asksContact && (
          <div className={styles.minPayQ}>
            <div className={styles.minPayQLabel}>
              Did {company.company} contact you?
              <span>If not, nothing is published. You can still rate them later.</span>
            </div>
            <div className={styles.minPayToggle}>
              <button
                type="button"
                aria-pressed={contacted === true}
                className={`${styles.minPayBtn} ${contacted === true ? styles.minPayBtnYesOn : ''}`}
                onClick={() => setContacted(true)}
              >
                Yes
              </button>
              <button
                type="button"
                aria-pressed={contacted === false}
                className={`${styles.minPayBtn} ${contacted === false ? styles.minPayBtnNoOn : ''}`}
                onClick={() => setContacted(false)}
              >
                No
              </button>
            </div>
          </div>
        )}

        {contacted === false && (
          <p className={styles.notContactedNote}>
            <Icon name="Info" size={15} />
            <span>
              {company.company} stays on your list as <b>Not contacted yet</b>. If they move you forward in their hiring,
              we’ll let you know so you can rate them.
            </span>
          </p>
        )}

        {showForm && (
          <>
            {/* Category rows */}
            <div className={styles.rateRows}>
              {CATS.map((cat) => (
                <div key={cat.key} className={styles.rateRow}>
                  <div className={styles.rateLabel}>
                    {cat.label}
                    <span>{cat.hint}</span>
                  </div>
                  <StarInput value={cats[cat.key]} onChange={(val) => setCat(cat.key, val)} />
                </div>
              ))}
            </div>

            {/* Salary minimum question */}
            <div className={styles.minPayQ}>
              <div className={styles.minPayQLabel}>
                Was the salary minimum from your profile honored?
                <span>If not, the overall rating cannot exceed 3.</span>
              </div>
              <div className={styles.minPayToggle}>
                <button
                  type="button"
                  aria-label="Yes, the salary minimum was honored"
                  aria-pressed={minPay === true}
                  className={`${styles.minPayBtn} ${minPay === true ? styles.minPayBtnYesOn : ''}`}
                  onClick={() => toggleMinPay(true)}
                >
                  Yes
                </button>
                <button
                  type="button"
                  aria-label="No, the salary minimum was not honored"
                  aria-pressed={minPay === false}
                  className={`${styles.minPayBtn} ${minPay === false ? styles.minPayBtnNoOn : ''}`}
                  onClick={() => toggleMinPay(false)}
                >
                  No
                </button>
              </div>
            </div>

            {/* Live overall rating: exactly what gets saved and shown */}
            <div className={styles.overallLive}>
              Overall rating: <strong>{stars ? stars.toFixed(1) : '—'}</strong>
              {stars > 0 && <Stars value={stars} size="sm" />}
              {minPay === false && stars > 0 && (
                <span className={styles.overallCapped}>Capped at 3 · minimum not honored</span>
              )}
            </div>

            {/* Comment */}
            <div className={styles.field}>
              <label htmlFor="rm-review">Your comment</label>
              <textarea
                id="rm-review"
                value={review}
                maxLength={COMMENT_MAX}
                onChange={(e) => setReview(e.target.value)}
                placeholder="What was the process, communication, culture like…"
              />
            </div>

            {/* Recommendation (optional) */}
            <div className={styles.recToggle}>
              {[
                { val: true, label: 'Recommend', icon: 'ThumbsUp', onCls: styles.recBtnYesOn },
                { val: false, label: 'Don’t recommend', icon: 'ThumbsDown', onCls: styles.recBtnNoOn },
              ].map((opt) => {
                const isOn = recommend === opt.val;
                return (
                  <button
                    key={String(opt.val)}
                    type="button"
                    aria-label={opt.label}
                    aria-pressed={isOn}
                    className={`${styles.recBtn} ${isOn ? opt.onCls : ''}`}
                    onClick={() => toggleRecommend(opt.val)}
                  >
                    <span className={styles.recBtnFace}>
                      <Icon name={opt.icon} size={15} />
                      {opt.label}
                    </span>
                    {isOn && (
                      <span
                        className={styles.recBtnX}
                        aria-label="Clear recommendation choice"
                        onClick={(e) => { e.stopPropagation(); setRecommend(null); }}
                      >
                        <Icon name="X" size={12} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className={styles.recNote}>Optional — you can leave it neutral.</p>

            {rulesNote && (
              <p className={styles.rulesNote}>
                <Icon name="Info" size={14} />
                <span>{rulesNote}</span>
              </p>
            )}
          </>
        )}

        {/* Buttons */}
        <div className={styles.modalFoot}>
          <p className={styles.anonNote}>
            <Icon name="Lock" size={12} />
            Your review is submitted anonymously
          </p>

          <div className={styles.modalFootActions}>
            <button type="button" className={styles.btnGhost} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            {contacted === false ? (
              <button type="button" className={styles.btnGold} onClick={handleSave} disabled={saving}>
                <Icon name="Check" size={16} />
                {saving ? 'Saving…' : 'Save'}
              </button>
            ) : (
              <button
                type="button"
                className={styles.btnGold}
                onClick={handleSave}
                disabled={!showForm || !isComplete || saving}
                aria-label="Save rating"
                title={showForm && !isComplete ? 'Rate the first three categories and answer the salary minimum question' : undefined}
              >
                <Icon name="Check" size={16} />
                {saving ? 'Saving…' : 'Save rating'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RatingModal;
