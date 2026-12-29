import { useEffect, useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { BoneRows } from 'components/ui/Skeleton';
import Unfold from 'components/ui/Unfold';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { getSignInHistory } from '../settingsApi';
import s from '../styles/settings.module.scss';

const FIRST = 3;

const when = (iso) => {
  const d = new Date(iso);
  if (isToday(d)) return `Today, ${format(d, 'HH:mm')}`;
  if (isYesterday(d)) return `Yesterday, ${format(d, 'HH:mm')}`;
  return format(d, 'd MMM yyyy, HH:mm');
};

const isPhone = (device) => /iphone|ipad|android|mobile/i.test(device || '');

/**
 * The account's sign-ins, newest first (the backend keeps one row per sign-in:
 * browser, device, city and IP as Clerk saw them). The first three show, the
 * rest behind "Show all". `refreshKey` reloads it. The admin's Settings shows its own
 * list here too (`load`).
 */
const SignInHistoryCard = ({ refreshKey, load = getSignInHistory }) => {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [all, setAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError('');
    load()
      .then((data) => { if (!cancelled) setRows(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setError('Could not load your sign-ins — please refresh.'); });
    return () => { cancelled = true; };
  }, [refreshKey, load]);

  const shown = rows ? (all ? rows : rows.slice(0, FIRST)) : [];

  return (
    <div className={styles.card}>
      <SectionHead
        icon="History"
        title="Sign-in history"
        subtitle="Your last sign-ins, newest first — only you see this list. Don't recognize one? Change your password and sign out of the other devices."
      />

      <ContentSwap id={error ? 'failed' : 'list'} fallback={<Skeleton part label="Loading your sign-ins…"><BoneRows icon={36} h={63} /></Skeleton>}>
        {(error || rows) && (
          <>
            {error && <p className={styles.devNote}>{error}</p>}
            {!error && rows?.length === 0 && <p className={styles.devNote}>No sign-ins recorded yet.</p>}

            {shown.length > 0 && (
              <Unfold as="ul" when={all} className={styles.devList}>
                {shown.map((row) => (
                  <li key={row.id} className={styles.devRow}>
                    <span className={styles.devIcon}>
                      <Icon name={isPhone(row.deviceInfo) ? 'Smartphone' : 'LogIn'} size={18} />
                    </span>
                    <div className={styles.devMain}>
                      <div className={styles.devTitle}>{row.deviceInfo || 'Unknown device'}</div>
                      <div className={styles.devMeta}>
                        {[row.location, row.ipAddress].filter(Boolean).join(' · ') || 'Location unknown'}
                        <span className={s.historyTimeInline}>{` · ${when(row.createdAt)}`}</span>
                      </div>
                    </div>
                    <time className={s.historyTime} dateTime={row.createdAt}>{when(row.createdAt)}</time>
                  </li>
                ))}
              </Unfold>
            )}

            {rows && rows.length > FIRST && (
              <button type="button" className={`${styles.btnSm} ${s.historyMore}`} onClick={() => setAll((v) => !v)}>
                <Icon name={all ? 'ChevronUp' : 'ChevronDown'} size={14} />
                {all ? 'Show fewer' : `Show all (${rows.length})`}
              </button>
            )}
          </>
        )}
      </ContentSwap>
    </div>
  );
};

export default SignInHistoryCard;
