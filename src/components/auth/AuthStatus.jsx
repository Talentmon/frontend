import { useState } from 'react';
import { useClerk } from '@clerk/react';
import Icon from '../AppIcon';
import styles from './authStatus.module.scss';

/**
 * What RequireAuth shows instead of a page while the account (/auth/me) loads,
 * or when it couldn't be loaded: offline, the server down or still waking up.
 */
export const AuthLoading = () => (
  <div className={styles.wrap} role="status" aria-live="polite">
    <div className={styles.loading}>
      <span className={styles.spinner} aria-hidden="true" />
      <span>Loading your account…</span>
    </div>
  </div>
);

export const AuthLoadError = ({ onRetry }) => {
  const clerk = useClerk();
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    setBusy(true);
    try {
      await onRetry();
    } catch {
      // Still failing: the card stays, the button comes back.
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card} role="alert">
        <span className={styles.icon} aria-hidden="true"><Icon name="WifiOff" size={22} /></span>
        <h2>Couldn&apos;t load your account</h2>
        <p>Talentmon isn&apos;t answering right now. Check your connection and try again in a moment.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.retry} onClick={retry} disabled={busy}>
            <Icon name="RefreshCw" size={16} />
            {busy ? 'Trying…' : 'Try again'}
          </button>
          <button type="button" className={styles.signOut} onClick={() => clerk.signOut({ redirectUrl: '/login' })}>
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};
