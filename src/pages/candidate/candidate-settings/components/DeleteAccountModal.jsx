import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { DELETION_REASONS } from '../settingsApi';

const CONFIRM_WORD = 'DELETE';

/**
 * The company Delete account dialog, for a candidate: what goes and what stays,
 * a reason, DELETE typed back and the password (checked by the backend; `error`
 * is its answer — a wrong password, or the 15-minute lock after five).
 */
const DeleteAccountModal = ({ isVisible, onClose, onConfirm, busy, error, onEdit }) => {
  // Focus moves into the dialog when it opens (Escape is handled below).
  const dialogRef = useRef(null);
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const isDeleting = !!busy;

  useEffect(() => {
    if (!isVisible) {
      setConfirmText('');
      setPassword('');
      setReason('');
      setComment('');
      return undefined;
    }
    dialogRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e?.key === 'Escape' && !isDeleting) onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isDeleting, onClose]);

  if (!isVisible) return null;

  const isMatch = confirmText.trim() === CONFIRM_WORD;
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
      onClick={(e) => { if (e?.target === e?.currentTarget && !isDeleting) onClose?.(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className={styles.dmodal} role="dialog" aria-modal="true" aria-labelledby="deleteModalTitle">
        <div className={styles.mHead}>
          <div className={styles.mHeadTop}>
            <div className={styles.mIcon}>
              <Icon name="AlertTriangle" size={23} />
            </div>
            <div className={styles.mHtext}>
              <p className={styles.mEyebrow}>Dangerous action</p>
              <h2 className={styles.mTitle} id="deleteModalTitle">Delete account</h2>
            </div>
            <button className={styles.mClose} onClick={onClose} aria-label="Close" disabled={isDeleting}>
              <Icon name="X" size={18} />
            </button>
          </div>
          <div className={styles.mSub}>This action is permanent and cannot be undone.</div>
        </div>

        <form className={styles.mBody} onSubmit={handleConfirm} noValidate>
          <ul className={styles.cons}>
            <li className={styles.consItem}>
              <span className={styles.consX}><Icon name="X" size={12} /></span>
              Your profile and CV are deleted, and companies can no longer find you in search.
            </li>
            <li className={styles.consItem}>
              <span className={styles.consX}><Icon name="X" size={12} /></span>
              Your login and sign-in history are deleted — you can't sign in to this account again.
            </li>
            <li className={styles.consItem}>
              <span className={`${styles.consX} ${styles.consInfo}`}><Icon name="LockOpen" size={12} /></span>
              Companies that already unlocked you keep the CV they unlocked, as it was then.
            </li>
            <li className={styles.consItem}>
              <span className={`${styles.consX} ${styles.consInfo}`}><Icon name="Star" size={12} /></span>
              Your company reviews stay on Talentmon, still anonymous.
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
            <textarea
              className={styles.reasonComment}
              rows={3}
              maxLength={500}
              placeholder="Tell us a bit more (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          )}

          <label className={styles.confirmLab} htmlFor="deleteConfirmInput">
            To confirm, type <b>{CONFIRM_WORD}</b>
          </label>
          <div className={`${styles.confirmField} ${isMatch ? styles.ok : ''}`}>
            <input
              id="deleteConfirmInput"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={CONFIRM_WORD}
              autoComplete="off"
              spellCheck="false"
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
            <button type="submit" className={styles.btnDel} disabled={!canDelete}>
              <Icon name="Trash2" size={16} />
              {isDeleting ? 'Deleting…' : 'Permanently delete account'}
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
