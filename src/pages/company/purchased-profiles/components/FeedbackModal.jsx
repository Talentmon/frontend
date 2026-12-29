import { useEffect, useRef, useState } from 'react';
import useDialogFocus from 'hooks/useDialogFocus';
import Select from 'components/ui/Select';
import AutoTextarea from 'components/ui/AutoTextarea';
import { closing } from 'components/ui/closing';
import styles from '../styles/purchased.module.scss';

const EMPTY = { rating: '', hireDate: '', position: '', salaryClauseRespected: '', comments: '' };
const RATING_LABELS = { 1: 'Poor', 2: 'Average', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

/** `onSubmitFeedback` answers whether it was saved: until then the window waits, and if it wasn't, what's typed stays. */
const FeedbackModal = ({
  isOpen,
  onClose,
  candidateProfile,
  onSubmitFeedback
}) => {
  const [feedback, setFeedback] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);
  // Focus moves into the form and stays there; Escape closes it.
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, { onClose, active: isOpen, disabled: sending });

  // Each opening starts clean for this candidate; "Position hired for" from their "Hiring for", if set.
  useEffect(() => {
    if (!isOpen) return;
    setFeedback({ ...EMPTY, position: candidateProfile?.hiringFor || '' });
    setHoverRating(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, candidateProfile?.id]);

  const handleInputChange = (field, value) => {
    setFeedback(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setSending(true);
    const saved = await onSubmitFeedback(candidateProfile?.id, feedback);
    setSending(false);
    if (saved) onClose();
  };

  if (!isOpen) return null;

  const isValid = feedback?.rating && feedback?.hireDate && feedback?.position && feedback?.salaryClauseRespected;
  const activeRating = hoverRating || Number(feedback?.rating) || 0;

  return (
    <div ref={closing} className={styles.overlay} onClick={(e) => e.target === e.currentTarget && !sending && onClose()}>
      <div ref={dialogRef} className={styles.modal} role="dialog" aria-modal="true" aria-label="Hiring feedback">
        <div className={styles.mHead}>
          <span className={styles.mIc}>
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6 6 .8-4.5 4.2 1.2 6L12 16l-5.7 3 1.2-6L3 8.8 9 8z" /></svg>
          </span>
          <div>
            <h2>Hiring feedback</h2>
            <p>Rate your experience with <b>{candidateProfile?.name}</b> — this helps keep the candidate pool high quality.</p>
          </div>
          <button type="button" className={styles.mClose} onClick={onClose} disabled={sending} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.mBody} inert={sending}>
            <div className={styles.cand}>
              <span className={styles.candAv}>{candidateProfile?.name?.charAt(0)}</span>
              <div>
                <b>{candidateProfile?.name}</b>
                <span>{candidateProfile?.position} · <span className={styles.candCo}>{candidateProfile?.company}</span></span>
              </div>
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.flabel}>Overall candidate rating <span className={styles.req}>*</span></label>
              <div className={styles.stars}>
                <div className={styles.starRow} onMouseLeave={() => setHoverRating(0)}>
                  {[1, 2, 3, 4, 5]?.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`${styles.star} ${activeRating >= v ? styles.on : ''}`}
                      aria-label={`${v} ${v === 1 ? 'star' : 'stars'}`}
                      onMouseEnter={() => setHoverRating(v)}
                      onClick={() => handleInputChange('rating', String(v))}
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6 6 .8-4.5 4.2 1.2 6L12 16l-5.7 3 1.2-6L3 8.8 9 8z" /></svg>
                    </button>
                  ))}
                </div>
                <span className={styles.starLabel}>{activeRating ? RATING_LABELS?.[activeRating] : 'Click to rate'}</span>
              </div>
            </div>

            <div className={styles.grid2}>
              <div className={styles.field}>
                <label className={styles.flabel} htmlFor="fm-hireDate">Hire date <span className={styles.req}>*</span></label>
                <input
                  id="fm-hireDate"
                  type="date"
                  className={styles.finput}
                  value={feedback?.hireDate}
                  onChange={(e) => handleInputChange('hireDate', e?.target?.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label className={styles.flabel} htmlFor="fm-position">Position hired for <span className={styles.req}>*</span></label>
                <input
                  id="fm-position"
                  type="text"
                  placeholder="e.g. Senior React Developer"
                  className={styles.finput}
                  value={feedback?.position}
                  onChange={(e) => handleInputChange('position', e?.target?.value)}
                  required
                />
              </div>
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.flabel} htmlFor="fm-clause">
                Did you honor the salary minimum clause you agreed to when unlocking the candidate? <span className={styles.req}>*</span>
              </label>
              <Select
                id="fm-clause"
                value={feedback?.salaryClauseRespected}
                onChange={(value) => handleInputChange('salaryClauseRespected', value)}
                placeholder="Select an answer"
                required
                options={[
                  { value: 'yes', label: 'Yes — we honored the clause' },
                  { value: 'no', label: 'No — we offered a lower salary' },
                ]}
              />
              <div className={styles.fhint}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                This helps us protect candidates and keep salary data on the platform honest.
              </div>
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.flabel} htmlFor="fm-comments">Additional comments</label>
              <AutoTextarea
                id="fm-comments"
                className={styles.ftext}
                placeholder="Describe your experience with the candidate, their strengths, areas for improvement..."
                value={feedback?.comments}
                onChange={(e) => handleInputChange('comments', e?.target?.value)}
              />
            </div>
          </div>

          <div className={styles.mFoot}>
            <button type="button" className={styles.btnCancel} onClick={onClose} disabled={sending}>Cancel</button>
            <button type="submit" className={styles.btnSend} disabled={!isValid || sending}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" /></svg>
              {sending ? 'Sending…' : 'Submit rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackModal;
