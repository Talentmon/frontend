import { useRef } from 'react';
import Icon from 'components/AppIcon';
import { BoneValue } from 'components/ui/Skeleton';
import { closing } from 'components/ui/closing';
import useDialogFocus from 'hooks/useDialogFocus';
import { useCreditBalance } from 'lib/creditBalance';
import { creditWord } from 'utils/formatCredits';
import { basisWord, formatSalaryAmount, periodWord, salaryClauseAmounts, salaryForView } from 'lib/salaryView';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/unlockModal.module.scss';

// Pieces of the unlock modals (2026-11-29 designs): one candidate
// (UnlockConfirmModal, Search + Bookmarked) and several at once
// (BulkActionsToolbar, Bookmarked). Styles: unlockModal.module.scss.

/**
 * Overlay + dialog + Close. A click on the dimmed page or Escape closes it, unless `busy`; focus moves
 * in and stays in while it's open (useDialogFocus).
 */
export const UnlockShell = ({ labelledBy, describedBy, onClose, busy = false, children }) => {
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, { onClose, disabled: busy });
  return (
  <div ref={closing} className={styles.overlay} onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
    <section ref={dialogRef} className={styles.modal} role="dialog" aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy}>
      <button type="button" className={styles.close} onClick={onClose} disabled={busy} aria-label="Close">
        <Icon name="X" size={18} strokeWidth={2.2} />
      </button>
      {children}
    </section>
  </div>
  );
};

// The header's open padlock (ink on the gold tile), as drawn in the design.
const HeadPadlock = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 10.5V7.6a4 4 0 0 1 7.7-1.5" fill="none" stroke="#0b1a2c" strokeWidth="2.4" strokeLinecap="round" />
    <rect x="4.5" y="10" width="15" height="11" rx="3" fill="#0b1a2c" />
    <circle cx="12" cy="14.6" r="1.6" fill="#F6C35A" />
    <path d="M12 15.6v2.2" stroke="#F6C35A" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Gold tile (the padlock, or `icon`), eyebrow and title. `count`: the number badge on the tile (bulk). */
export const UnlockHead = ({ eyebrow, title, titleId, icon, count }) => (
  <header className={styles.head}>
    <span className={styles.headIcon} aria-hidden="true">
      {icon ? <Icon name={icon} size={22} strokeWidth={2.2} color="#0b1a2c" /> : <HeadPadlock />}
      {count != null && <span className={styles.headCount}>{count}</span>}
    </span>
    <div className={styles.headText}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 className={styles.title} id={titleId}>{title}</h2>
    </div>
  </header>
);

const Silhouette = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 46 46" aria-hidden="true">
    <circle cx="23" cy="18.5" r="7.5" fill="#6F8197" />
    <path d="M8 46c1.2-9.5 7.4-15 15-15s13.8 5.5 15 15z" fill="#6F8197" />
  </svg>
);

/** "Bucharest · 9 years · On-site": only the parts the profile has. */
const CandidateMeta = ({ candidate }) => {
  const years = candidate?.experience;
  const items = [
    candidate?.location && (
      <span key="city">
        <Icon name="MapPin" size={13} />
        {candidate.location}
      </span>
    ),
    typeof years === 'number' && <span key="years">{years} {years === 1 ? 'year' : 'years'}</span>,
    candidate?.workArrangement && <span key="mode">{candidate.workArrangement}</span>
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <p className={styles.meta}>
      {items.flatMap((item, i) => (i ? [<span key={`dot${i}`} aria-hidden="true">·</span>, item] : [item]))}
    </p>
  );
};

/**
 * Locked avatar, position, meta, and the salary minimum in the company's
 * salary view (net or gross, per month or per year). `small`: the bulk list's
 * 40px avatar. On phones the salary chip goes under them, across.
 */
export const UnlockCandidate = ({ candidate, salaryView, small = false, as: Tag = 'div' }) => {
  const salary = salaryForView(candidate?.expectedSalary, salaryView);
  const avatar = small ? 40 : 46;
  return (
    <Tag className={`${styles.who} ${small ? styles.whoSm : ''}`}>
      <div className={styles.avatar} aria-hidden="true">
        <div className={styles.avatarFace}>
          <Silhouette size={avatar} />
        </div>
        <span className={styles.lockBadge} />
      </div>
      <div className={styles.info}>
        <p className={styles.position} title={candidate?.position || undefined}>
          {candidate?.position || 'Candidate'}
        </p>
        <CandidateMeta candidate={candidate} />
      </div>
      {salary && (
        <div className={styles.salary}>
          <span className={styles.salaryK}>Salary minimum</span>
          <span className={styles.salaryV}>{formatSalaryAmount(salary)}</span>
          <span className={styles.salaryK}>{basisWord(salary.basis)} / {periodWord(salary.period, 'long')}</span>
        </div>
      )}
    </Tag>
  );
};

const REVEALS = [
  { icon: 'User', label: 'Full name' },
  { icon: 'Mail', label: 'Contact info' },
  { icon: 'FileText', label: 'Full profile' }
];

/** "Unlocking reveals": Full name, Contact info, Full profile. */
export const UnlockReveals = ({ id, label = 'Unlocking reveals' }) => (
  <div className={styles.reveals}>
    <p className={styles.revealsK} id={id}>{label}</p>
    <ul className={styles.revealsList}>
      {REVEALS.map(({ icon, label: item }) => (
        <li key={item}>
          <span className={styles.revealIcon} aria-hidden="true">
            <Icon name={icon} size={14} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  </div>
);

/** "7 → 6 Credits" */
export const BalanceChange = ({ now, cost }) => {
  const after = Math.max(now - (cost ?? 0), 0);
  return (
    <dd className={styles.after}>
      <span className={styles.srText}>From </span>
      {formatNumber(now)}
      <span className={styles.afterArrow} aria-hidden="true">
        <Icon name="ArrowRight" size={14} strokeWidth={2.2} />
      </span>
      <span className={styles.srText}> to </span>
      <strong>{formatNumber(after)}</strong>
      {creditWord(after)}
    </dd>
  );
};

/** The company's own balance; grey until it has loaded, and "—" when it couldn't be read. */
export const BalanceAfter = ({ cost }) => {
  const { balance: now, loaded, failed } = useCreditBalance();
  if (!loaded) return <BoneValue as="dd" className={styles.after} ready={failed} w={96} dark>—</BoneValue>;
  return <BalanceChange now={now} cost={cost} />;
};

/** The gold note with its heading ("Salary clause"); children are its text. */
export const UnlockNote = ({ title, children }) => (
  <div className={styles.note} role="note">
    <span className={styles.noteIcon} aria-hidden="true">
      <Icon name="Info" size={16} />
    </span>
    <div className={styles.noteText}>
      {title && <p className={styles.noteTitle}>{title}</p>}
      {children}
    </div>
  </div>
);

/**
 * "Salary clause" for one candidate: the amount as the company views salaries, the other basis in
 * brackets. The backend keeps the same sentence with the unlock (unlocks/salary-clause.ts).
 */
export const SalaryClause = ({ candidate, salaryView }) => {
  const amounts = salaryClauseAmounts(candidate?.expectedSalary, salaryView);
  return (
    <UnlockNote title="Salary clause">
      <p>
        By unlocking, I accept that{' '}
        <strong>
          {amounts
            ? `the salary stated by the candidate, ${amounts}, is the salary minimum that will be offered to them.`
            : 'the salary stated by the candidate is the salary minimum that will be offered to them.'}
        </strong>
      </p>
    </UnlockNote>
  );
};
