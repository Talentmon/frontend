import { useState } from 'react';
import { useClerk } from '@clerk/react';
import Icon from '../AppIcon';
import { Bone, BoneCard, BoneLines } from '../ui/Skeleton';
import styles from './authStatus.module.scss';

/**
 * What RequireAuth shows instead of a page while the account (/auth/me) loads,
 * or when it couldn't be loaded: offline, the server down or still waking up.
 */
export const AuthLoading = () => (
  <div className={`ui-app ${styles.loading}`}>
    <span role="status" className={styles.srText}>Loading your account…</span>
    {/* The bar every signed-in page has (AppHeader), so it stands still when the page comes. */}
    <div className="ui-header" aria-hidden="true">
      <div className="ui-header__bar">
        <div className="ui-header__brand">
          <span className="ui-header__home">
            <span className="ui-header__logo">
              <img src="/assets/images/talentmon.png" alt="" className="ui-header__logo-img" />
            </span>
            <span className="ui-header__wordmark">
              <span className="ui-header__title">Talent<span className="ui-header__title-accent">mon</span></span>
            </span>
          </span>
        </div>
        <Bone w={150} h={32} r={10} dark />
      </div>
    </div>
    <div className={styles.page}>
      <Bone w={260} h={30} r={9} />
      <div className={styles.cards}>
        {[1, 2, 3].map((n) => <BoneCard key={n} h={220}><BoneLines widths={['46%', '92%', '84%', '58%']} gap={16} /></BoneCard>)}
      </div>
    </div>
  </div>
);

/**
 * The account was deleted, but its login is still there (Clerk removes it a moment later, or the backend asks again
 * until it does). Shown instead of any page, and on the login page.
 */
export const AccountDeleted = () => {
  const clerk = useClerk();

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <span className={`${styles.icon} ${styles.stop}`} aria-hidden="true"><Icon name="UserX" size={22} /></span>
        <h2>This account was deleted</h2>
        <p>It can&apos;t be opened any more, but you can create a new one with the same email. If the email is still taken, try again in an hour.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.retry} onClick={() => clerk.signOut({ redirectUrl: '/login' })}>Sign out</button>
        </div>
      </div>
    </div>
  );
};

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
