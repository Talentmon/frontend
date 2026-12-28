import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { format } from 'date-fns';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import s from '../styles/settings.module.scss';

/**
 * Every company that unlocked the candidate, newest first (`rows` from
 * GET /candidates/me/unlocks). A company with a public page links to it; a
 * deleted one, or one Talentmon suspended, keeps its name.
 */
const UnlockLogModal = ({ rows, onClose }) => {
  const dialogRef = useRef(null);
  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div ref={closing} className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} tabIndex={-1} className={styles.dmodal} role="dialog" aria-modal="true" aria-labelledby="unlockLogTitle">
        <div className={styles.mHead}>
          <div className={styles.mHeadTop}>
            <div className={`${styles.mIcon} ${styles.mIconGold}`}>
              <Icon name="ScrollText" size={22} />
            </div>
            <div className={styles.mHtext}>
              <p className={`${styles.mEyebrow} ${styles.mEyebrowGold}`}>{rows.length === 1 ? '1 company' : `${rows.length} companies`}</p>
              <h2 className={styles.mTitle} id="unlockLogTitle">Unlock log</h2>
            </div>
            <button className={styles.mClose} onClick={onClose} aria-label="Close">
              <Icon name="X" size={18} />
            </button>
          </div>
          <div className={styles.mSub}>Every company that unlocked your profile, newest first. Each one sees your full CV and contact details.</div>
        </div>
        <div className={styles.mBody}>
          {rows.length === 0 ? (
            <p className={`${s.empty} ${s.logEmpty}`}>No company has unlocked your profile yet.</p>
          ) : (
            <ul className={s.logList}>
              {rows.map(({ id, unlockedAt, company }) => (
                <li key={id} className={s.logRow}>
                  <span className={s.logAvatar} aria-hidden="true">
                    {company.logoUrl ? <img src={company.logoUrl} alt="" /> : company.name.charAt(0).toUpperCase()}
                  </span>
                  <div className={s.logMain}>
                    {company.hasPage ? (
                      <Link className={s.logLink} to={`/company-details/${company.id}`}>{company.name}</Link>
                    ) : (
                      <b>{company.name}</b>
                    )}
                    {!company.hasPage && <span>{company.deleted ? 'No longer on Talentmon' : 'Not on Talentmon right now'}</span>}
                  </div>
                  <time className={s.logDate} dateTime={unlockedAt}>{format(new Date(unlockedAt), 'd MMM yyyy')}</time>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.mActions}>
            <button type="button" className={styles.btnCancel} onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnlockLogModal;
