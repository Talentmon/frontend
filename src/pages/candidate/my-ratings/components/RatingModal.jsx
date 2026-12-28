import { Fragment, useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import ContentSwap from 'components/ui/ContentSwap';
import StarInput from './StarInput';
import Stars from './Stars';
import { CATS, calcStars, COMMENT_MAX, fmtDate } from '../utils';
import styles from '../styles/myRatings.module.scss';

const EMPTY_CATS = { process: 0, comms: 0, culture: 0, benefits: 0 };

// The comment box grows with its text: 2 to 8 lines of ~62 characters.
const commentRows = (text) =>
  Math.max(2, Math.min(8, text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 62)), 0)));

/** A question with Yes / No beside it; picking the chosen answer again clears it. */
const YesNo = ({ title, hint, value, onChange, yesLabel, noLabel }) => (
  <div className={styles.question}>
    <div className={styles.questionText}>
      <span className={styles.questionTitle}>{title}</span>
      <span className={styles.questionHint}>{hint}</span>
    </div>
    <div className={styles.segGroup} role="group" aria-label={title}>
      <button
        type="button"
        aria-label={yesLabel}
        aria-pressed={value === true}
        className={`${styles.seg} ${value === true ? styles.segYesOn : ''}`}
        onClick={() => onChange(value === true ? null : true)}
      >
        Yes
      </button>
      <button
        type="button"
        aria-label={noLabel}
        aria-pressed={value === false}
        className={`${styles.seg} ${value === false ? styles.segNoOn : ''}`}
        onClick={() => onChange(value === false ? null : false)}
      >
        No
      </button>
    </div>
  </div>
);

// Writing or changing the one review of a company, per the 2026-12-09 designs
// (CandRateStart, CandRateForm). A new review starts with "Did <company>
// contact you?": No saves "Not contacted" (no stars, nothing public). Benefits
// are optional; the stars are the average of what was rated.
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

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const setCat = (key, val) => setCats((prev) => ({ ...prev, [key]: val }));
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
  const canSave = contacted === false || (showForm && isComplete);

  return (
    <div ref={closing} className={styles.modalOverlay} onClick={handleOverlayClick}>
      <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="rm-title">
        <header className={styles.modalHead}>
          <span className={`${styles.logo} ${styles.logoModal}`} style={{ background: company.color }} aria-hidden="true">
            {company.company[0]}
          </span>
          <div className={styles.modalHeadText}>
            <h2 id="rm-title" className={styles.modalTitle}>
              {isEdit ? `Edit rating for ${company.company}` : `Rate ${company.company}`}
            </h2>
            <p className={styles.meta}>
              {[company.industry, company.city].filter(Boolean).map((part, i) => (
                <Fragment key={i}>
                  {i > 0 && <span className={styles.dot} aria-hidden="true">·</span>}
                  {part}
                </Fragment>
              ))}
            </p>
          </div>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <Icon name="X" size={18} />
          </button>
        </header>

        <div className={styles.modalBody}>
          <ContentSwap id={contacted} className={styles.modalParts}>
            {/* Did they get in touch at all? Gone once answered Yes: a wrong Yes is undone with Cancel. */}
            {asksContact && contacted !== true && (
              <YesNo
                title={`Did ${company.company} contact you?`}
                hint="If not, nothing is published. You can still rate them later."
                value={contacted}
                onChange={setContacted}
                yesLabel={`Yes, ${company.company} contacted me`}
                noLabel={`No, ${company.company} didn’t contact me`}
              />
            )}

            {contacted === false && (
              <p className={styles.infoBox}>
                <Icon name="Info" size={17} />
                <span>
                  Thanks for telling us. Nothing about {company.company} is published, and you can still rate them
                  {company.closesAt ? ` until ${fmtDate(company.closesAt)}.` : ' later.'}
                </span>
              </p>
            )}

            {showForm && (
              <>
                {/* Category rows */}
                <div className={styles.rateBlock}>
                  <span className={styles.eyebrow}>Your experience</span>
                  {CATS.map((cat) => (
                    <div key={cat.key} className={styles.rateRow}>
                      <div className={styles.rateLabel}>
                        <span className={styles.rateName}>{cat.label}</span>
                        <span className={styles.rateHint}>{cat.hint}</span>
                      </div>
                      <StarInput value={cats[cat.key]} onChange={(val) => setCat(cat.key, val)} />
                    </div>
                  ))}
                </div>

                {/* Salary minimum question */}
                <YesNo
                  title="Was your salary minimum honored?"
                  hint="If not, the overall rating can’t go above 3."
                  value={minPay}
                  onChange={setMinPay}
                  yesLabel="Yes, the salary minimum was honored"
                  noLabel="No, the salary minimum was not honored"
                />

                {/* Live overall rating: exactly what gets saved and shown. Until the
                    three required categories are rated there is none yet. */}
                <div className={styles.overall}>
                  <div className={styles.overallMain}>
                    <span className={`${styles.eyebrow} ${styles.eyebrowGold}`}>Overall</span>
                    {stars > 0 ? (
                      <>
                        <span className={styles.score}>
                          <span className={styles.overallNum}>{stars.toFixed(1)}</span>
                          <span className={styles.scoreOf}>/5</span>
                        </span>
                        <Stars value={stars} size="sm" />
                      </>
                    ) : (
                      <span className={styles.overallEmpty}>Shows once you rate the first three</span>
                    )}
                  </div>
                  {minPay === false && stars > 0 && (
                    <span className={styles.cappedPill}>Capped at 3 · minimum not honored</span>
                  )}
                </div>

                {/* Comment */}
                <div className={styles.formField}>
                  <label htmlFor="rm-review" className={styles.fieldLabel}>
                    Your comment<span>Optional</span>
                  </label>
                  <textarea
                    id="rm-review"
                    className={styles.textarea}
                    rows={commentRows(review)}
                    value={review}
                    maxLength={COMMENT_MAX}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="What were the process, communication and culture like?"
                  />
                </div>

                {/* Recommendation (optional) */}
                <div className={styles.formField}>
                  <span className={styles.fieldLabel}>
                    Would you recommend them?<span>Optional, you can stay neutral</span>
                  </span>
                  <div className={styles.recToggle} role="group" aria-label="Would you recommend them?">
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
                            <Icon name={opt.icon} size={17} />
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
                </div>

                {rulesNote && (
                  <p className={`${styles.infoBox} ${styles.rulesNote}`}>
                    <Icon name="Info" size={16} />
                    <span>{rulesNote}</span>
                  </p>
                )}
              </>
            )}
          </ContentSwap>
        </div>

        <footer className={styles.modalFoot}>
          <span className={styles.anonNote}>
            <span className={styles.anonIcon} aria-hidden="true">
              <Icon name="Lock" size={14} strokeWidth={2.1} />
            </span>
            Your review is anonymous
          </span>

          <div className={styles.modalFootActions}>
            <button type="button" className={styles.btnGhost} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button
              type="button"
              className={styles.btnGold}
              onClick={handleSave}
              disabled={!canSave || saving}
              title={showForm && !isComplete ? 'Rate the first three categories and answer the salary minimum question' : undefined}
            >
              <Icon name="Check" size={16} strokeWidth={2.4} />
              {saving ? 'Saving…' : contacted === false ? 'Save answer' : 'Save rating'}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
};

export default RatingModal;
