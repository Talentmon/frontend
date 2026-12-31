import { useEffect, useRef, useState } from 'react';
import useDialogFocus from 'hooks/useDialogFocus';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import AutoTextarea from 'components/ui/AutoTextarea';
import { formatCredits } from 'utils/formatCredits';
import { DELETION_REASONS, getCreditBalance } from '../companyApi';
import styles from '../styles/company.module.scss';

/** Owner only. The company name typed back, a reason and the owner's password (checked by the backend; `error` is its answer). */
const DeleteAccountModal = ({ isVisible, companyName, onClose, onConfirm, busy, error, onEdit }) => {
  // Focus moves into the dialog and stays there (Escape is handled below).
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, { active: !!isVisible });
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  // undefined while loading, null if it couldn't be loaded.
  const [credits, setCredits] = useState(undefined);
  const isDeleting = !!busy;

  useEffect(() => {
    if (!isVisible) {
      setConfirmText('');
      setPassword('');
      setReason('');
      setComment('');
      setCredits(undefined);
      return;
    }
    let cancelled = false;
    getCreditBalance()
      .then((balance) => { if (!cancelled) setCredits(balance); })
      .catch(() => { if (!cancelled) setCredits(null); });
    const handleKeyDown = (e) => {
      if (e?.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelled = true;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const isMatch = confirmText?.trim() === companyName;
  const canDelete = isMatch && !!reason && !!password && !isDeleting;

  const handleConfirm = (e) => {
    e.preventDefault();
    if (!canDelete) return;
    onConfirm?.({ password, reason, comment: reason === 'OTHER' ? comment.trim() : undefined });
  };

  return (
    <div
      ref={closing}
      className={styles.overlay}
      onClick={(e) => { if (e?.target === e?.currentTarget) onClose?.(); }}
    >
      <div ref={dialogRef} className={styles.dmodal} role="dialog" aria-modal="true" aria-labelledby="deleteModalTitle">
        <div className={styles.mHead}>
          <div className={styles.mHeadTop}>
            <div className={styles.mIcon}>
              <Icon name="AlertTriangle" size={23} />
            </div>
            <div className={styles.mHtext}>
              <p className={styles.mEyebrow}>Dangerous action</p>
              <h2 className={styles.mTitle} id="deleteModalTitle">Delete account</h2>
            </div>
            <button className={styles.mClose} onClick={onClose} aria-label="Close">
              <Icon name="X" size={18} />
            </button>
          </div>
          <div className={styles.mSub}>This action is permanent and cannot be undone.</div>
        </div>

        <form className={styles.mBody} onSubmit={handleConfirm} noValidate>
          <ul className={styles.cons}>
            <li className={styles.consItem}>
              <span className={styles.consX}><Icon name="X" size={12} /></span>
              Your company profile is removed and every team member loses access — their logins are deleted too.
            </li>
            {(credits === null || credits > 0) && (
              <li className={styles.consItem}>
                <span className={styles.consX}><Icon name="X" size={12} /></span>
                {credits > 0
                  ? <span>You have <b>{formatCredits(credits)}</b> — they will be lost and are not refunded.</span>
                  : 'Any remaining Credits will be lost and are not refunded.'}
              </li>
            )}
            <li className={styles.consItem}>
              <span className={`${styles.consX} ${styles.consInfo}`}><Icon name="Star" size={12} /></span>
              Reviews stay on Talentmon — if you create a new account for the same company, your reviews will follow you.
            </li>
          </ul>

          <div className={styles.confirmLab} id="deleteReasonLabel">Why are you deleting your account?</div>
          <div className={styles.reasonList} role="radiogroup" aria-labelledby="deleteReasonLabel">
            {DELETION_REASONS.map((option) => (
              <label key={option.value} className={`${styles.reasonOpt} ${reason === option.value ? styles.on : ''}`}>
                <input
                  type="radio"
                  name="deleteReason"
                  value={option.value}
                  checked={reason === option.value}
                  onChange={() => setReason(option.value)}
                />
                <span className={styles.reasonDot} />
                {option.label}
              </label>
            ))}
          </div>
          {reason === 'OTHER' && (
            <AutoTextarea
              className={styles.reasonComment}
              maxLength={500}
              placeholder="Tell us a bit more (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          )}

          <label className={styles.confirmLab} htmlFor="deleteConfirmInput">
            To confirm, type the company name <b>{companyName}</b>
          </label>
          <div className={`${styles.confirmField} ${isMatch ? styles.ok : ''}`}>
            <input
              id="deleteConfirmInput"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e?.target?.value)}
              placeholder={companyName}
              autoComplete="off"
              spellCheck="false"
              aria-label="Company name to confirm"
            />
            <span className={styles.tick}><Icon name="Check" size={18} /></span>
          </div>

          <label className={styles.confirmLab} htmlFor="deletePasswordInput">Enter your password</label>
          <div className={styles.confirmField}>
            <input
              id="deletePasswordInput"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); onEdit?.(); }}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>
          {error && <div className={styles.mError} role="alert">{error}</div>}

          <div className={styles.mActions}>
            <button
              type="submit"
              className={styles.btnDel}
              disabled={!canDelete}
            >
              <Icon name="Trash2" size={16} />
              {isDeleting ? 'Deleting...' : 'Permanently delete account'}
            </button>
            <button type="button" className={styles.btnCancel} onClick={onClose} disabled={isDeleting}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DeleteAccountModal;
