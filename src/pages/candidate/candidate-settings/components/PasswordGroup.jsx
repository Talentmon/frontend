import { useState } from 'react';
import { useClerk } from '@clerk/react';
import Icon from 'components/AppIcon';
import { FieldError, Group, Hint } from 'pages/company/company-profile-settings/components/FormBits';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';

// Weak / Okay / Strong for the new password — a nudge only; Clerk does the real check.
const STRENGTH = [
  { label: '', color: '#8693a0' },
  { label: 'Weak', color: '#D14343' },
  { label: 'Okay', color: '#E6A93C' },
  { label: 'Strong', color: '#2E9E63' },
];

const strengthLevel = (pw) => {
  if (!pw) return 0;
  if (pw.length < 8) return 1;
  let score = 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 2) return 1;
  return score <= 3 ? 2 : 3;
};

/**
 * Change password, the same form as the company Account settings: current,
 * new (with strength) and confirm (typed, not pasted), and "Sign out of all
 * other devices", on by default. `onChanged` runs after a change, so the
 * devices list can drop the signed-out ones.
 */
const PasswordGroup = ({ fireToast, onChanged }) => {
  const clerk = useClerk();
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwShow, setPwShow] = useState(false);
  // On by default: a password usually changes because someone else might know the old one.
  const [pwSignOutOthers, setPwSignOutOthers] = useState(true);
  const [pwBusy, setPwBusy] = useState(false);

  const pwTooShort = pwNew.length > 0 && pwNew.length < 8;
  const pwMismatch = pwConfirm.length > 0 && pwConfirm !== pwNew;
  const pwMatch = pwConfirm.length > 0 && pwConfirm === pwNew;
  const level = strengthLevel(pwNew);
  const canUpdate = !!pwCurrent && !!pwNew && !!pwConfirm && !pwTooShort && !pwMismatch;

  const changePassword = async () => {
    if (!canUpdate) return;
    setPwBusy(true);
    try {
      await clerk.user.updatePassword({ currentPassword: pwCurrent, newPassword: pwNew, signOutOfOtherSessions: pwSignOutOthers });
      setPwCurrent('');
      setPwNew('');
      setPwConfirm('');
      fireToast(pwSignOutOthers ? 'Password updated — other devices were signed out' : 'Password updated');
      onChanged?.();
    } catch (err) {
      fireToast(err?.errors?.[0]?.message || 'Could not update password — check your current password.', 'error');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <Group label="Password">
      <div className={styles.field}>
        <label className={styles.flabel} htmlFor="pwCurrent">Current password</label>
        <div className={styles.inputIcon}>
          <Icon name="Lock" size={16} />
          <input
            id="pwCurrent"
            className={styles.finput}
            type="password"
            autoComplete="current-password"
            placeholder="Enter your current password"
            value={pwCurrent}
            onChange={(e) => setPwCurrent(e.target.value)}
          />
        </div>
      </div>
      <div aria-hidden="true" />

      <div className={styles.field}>
        <label className={styles.flabel} htmlFor="pwNew">New password</label>
        <div className={`${styles.inputIcon} ${styles.inputIconR}`}>
          <Icon name="Lock" size={16} />
          <input
            id="pwNew"
            className={styles.finput}
            type={pwShow ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={pwNew}
            onChange={(e) => setPwNew(e.target.value)}
          />
          <button
            type="button"
            className={`${styles.inInputBtn} ${styles.inInputBtnGrey}`}
            aria-label={pwShow ? 'Hide password' : 'Show password'}
            title={pwShow ? 'Hide password' : 'Show password'}
            onClick={() => setPwShow((v) => !v)}
          >
            <Icon name={pwShow ? 'EyeOff' : 'Eye'} size={17} strokeWidth={1.9} />
          </button>
        </div>
        {pwNew && (
          <div className={styles.pwStrength}>
            <span className={styles.pwBars} aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <span key={i} style={i <= level ? { background: STRENGTH[level].color } : undefined} />
              ))}
            </span>
            <span className={styles.pwLevel} style={{ color: STRENGTH[level].color }} aria-live="polite">
              {STRENGTH[level].label}
            </span>
          </div>
        )}
        {pwTooShort && <Hint>Use at least 8 characters.</Hint>}
      </div>

      <div className={styles.field}>
        <label className={styles.flabel} htmlFor="pwConfirm">Confirm new password</label>
        <div className={styles.inputIcon}>
          <Icon name="Lock" size={16} />
          <input
            id="pwConfirm"
            className={pwMismatch ? `${styles.finput} ${styles.finvalid}` : styles.finput}
            type={pwShow ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Type the new password again"
            value={pwConfirm}
            aria-invalid={pwMismatch}
            onChange={(e) => setPwConfirm(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
          />
        </div>
        {pwMismatch && <FieldError>The passwords don't match yet.</FieldError>}
        {pwMatch && (
          <span className={styles.okMsg} style={{ marginTop: 6, fontSize: 12.5, fontWeight: 400 }}>
            <Icon name="Check" size={13} strokeWidth={2.6} />
            Passwords match.
          </span>
        )}
        <Hint>Type it again — pasting is disabled here.</Hint>
      </div>

      <div className={styles.pwFoot}>
        <label className={styles.pwOthers}>
          <input type="checkbox" checked={pwSignOutOthers} onChange={(e) => setPwSignOutOthers(e.target.checked)} />
          <span className={`${styles.bCheck} ${pwSignOutOthers ? styles.checked : ''}`}><Icon name="Check" size={12} strokeWidth={3.4} /></span>
          Sign out of all other devices
        </label>
        <button type="button" className={styles.btnGold} disabled={pwBusy || !canUpdate} onClick={changePassword}>
          <Icon name="KeyRound" size={16} />
          {pwBusy ? 'Updating…' : 'Update password'}
        </button>
      </div>
    </Group>
  );
};

export default PasswordGroup;
