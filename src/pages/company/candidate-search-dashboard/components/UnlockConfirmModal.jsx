import { useState } from 'react';
import { useNavigate } from 'react-router';
import Icon from 'components/AppIcon';
import Image from 'components/AppImage';
import { hasPhoto, initialsOf } from 'utils/personInitials';
import { formatCredits } from 'utils/formatCredits';
import { salaryClauseAmounts, useSalaryView } from 'lib/salaryView';
import { BalanceAfter, UnlockCandidate, UnlockHead, UnlockNote, UnlockReveals, UnlockShell } from './UnlockModalParts';
import styles from '../styles/unlockModal.module.scss';

/**
 * "Unlock this candidate?" from Search and Bookmarked. The salary is shown the
 * way the company views salaries (net or gross, per month or per year, picked
 * in the Salary filter / Company information): that amount in the chip beside
 * the position, and first in the salary clause, with the other basis for the
 * same period in brackets. The backend keeps the same sentence with the unlock
 * (unlocks/salary-clause.ts).
 */
const UnlockConfirmModal = ({ candidate, creditCost, balance, onConfirm, onClose }) => {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [salaryView] = useSalaryView();

  if (!candidate) return null;

  const clauseSalary = salaryClauseAmounts(candidate?.expectedSalary, salaryView);

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      await onConfirm();
      setUnlocked(true);
    } catch {
      // Error toast is already shown by the caller — just let the user retry.
    } finally {
      setConfirming(false);
    }
  };

  const handleGoToPurchased = () => {
    onClose();
    navigate('/purchased-profiles');
  };

  if (unlocked) {
    return (
      <UnlockShell labelledBy="unlockModalTitle" onClose={onClose}>
        <div className={styles.doneHead}>
          <div className={styles.doneAvatar}>
            {hasPhoto(candidate?.avatar)
              ? <Image src={candidate?.avatar} alt={candidate?.name} />
              : <span className={styles.doneInitials} aria-hidden="true">{initialsOf(candidate?.name)}</span>}
          </div>
          <div>
            <span className={styles.doneName} id="unlockModalTitle">{candidate?.name}</span>
            <span className={styles.doneRole}>{candidate?.position}</span>
          </div>
        </div>

        <p className={styles.doneSub}>
          The candidate is now available on the <b>"Purchased"</b> page, where you can view their contact information.
        </p>

        <div className={styles.actions}>
          <span className={styles.doneBadge}>
            <Icon name="CheckCircle2" size={20} />
            Candidate unlocked
          </span>
          <button type="button" className={styles.purchased} onClick={handleGoToPurchased}>
            <Icon name="ArrowUpRight" size={16} />
            Purchased
          </button>
        </div>
      </UnlockShell>
    );
  }

  return (
    <UnlockShell labelledBy="unlockModalTitle" describedBy="unlockModalReveals" onClose={onClose} busy={confirming}>
      <UnlockHead eyebrow="Unlocking profile" title="Unlock this candidate?" titleId="unlockModalTitle" />

      <div className={styles.candidate}>
        <UnlockCandidate candidate={candidate} salaryView={salaryView} />
        <div className={styles.rule} />
        <UnlockReveals id="unlockModalReveals" />
      </div>

      <dl className={styles.rows}>
        <div className={styles.row}>
          <dt>Price</dt>
          <dd className={styles.price}>{formatCredits(creditCost)}</dd>
        </div>
        <div className={styles.row}>
          <dt>Balance after</dt>
          <BalanceAfter balance={balance} cost={creditCost} />
        </div>
      </dl>

      <UnlockNote title="Salary clause">
        <p>
          By unlocking, I accept that{' '}
          <strong>
            {clauseSalary
              ? `the salary stated by the candidate, ${clauseSalary}, is the salary minimum that will be offered to them.`
              : 'the salary stated by the candidate is the salary minimum that will be offered to them.'}
          </strong>
        </p>
      </UnlockNote>

      <div className={styles.actions}>
        <button type="button" className={styles.go} onClick={handleConfirm} disabled={confirming}>
          <Icon name="Unlock" size={18} strokeWidth={2.1} />
          {confirming ? 'Unlocking…' : 'Confirm unlock'}
        </button>
        <button type="button" className={styles.cancel} onClick={onClose} disabled={confirming}>
          Cancel
        </button>
      </div>
    </UnlockShell>
  );
};

export default UnlockConfirmModal;
