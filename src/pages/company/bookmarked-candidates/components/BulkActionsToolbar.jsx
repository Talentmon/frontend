import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import Unfold from 'components/ui/Unfold';
import Image from 'components/AppImage';
import { hasPhoto, initialsOf } from 'utils/personInitials';
import { creditWord, formatCredits } from 'utils/formatCredits';
import { formatNumber } from 'utils/numbers';
import { salaryClauseParts, useSalaryView } from 'lib/salaryView';
import { lacksCredits } from 'lib/creditBalance';
import useDialogFocus from 'hooks/useDialogFocus';
import {
  BalanceAfter,
  UnlockCandidate,
  UnlockHead,
  UnlockNote,
  UnlockReveals,
  UnlockShell
} from '../../candidate-search-dashboard/components/UnlockModalParts';
import unlockStyles from '../../candidate-search-dashboard/styles/unlockModal.module.scss';
import styles from '../styles/bookmarked.module.scss';

/**
 * After a bulk unlock: who got unlocked (real names and photos), and the way
 * to Purchased. The page (index.jsx) shows it, so it stays up even when the
 * unlock empties the list and the toolbar goes.
 */
export const BulkUnlockedModal = ({ candidates, onClose }) => {
  const navigate = useNavigate();
  const handleGoToPurchased = () => {
    onClose();
    navigate('/purchased-profiles');
  };

  return (
    <UnlockShell labelledBy="bulkUnlockedText" onClose={onClose}>
      {/* Clear of Close, which sits over the top right. */}
      <ul className={`${unlockStyles.doneList} ${unlockStyles.doneListTop}`}>
        {candidates.map((candidate) => (
          <li key={candidate?.id}>
            <div className={unlockStyles.donePhoto}>
              {hasPhoto(candidate?.avatar)
                ? <Image src={candidate?.avatar} alt={candidate?.name} />
                : <span className={unlockStyles.doneInitials} aria-hidden="true">{initialsOf(candidate?.name)}</span>}
            </div>
            <div className={unlockStyles.doneInfo}>
              <span className={unlockStyles.doneRowName}>
                <span>{candidate?.name}</span>
                <Icon name="CheckCircle2" size={15} />
              </span>
              <span className={unlockStyles.doneRowRole}>{candidate?.position}</span>
            </div>
          </li>
        ))}
      </ul>

      <p className={unlockStyles.doneSub} id="bulkUnlockedText">
        {candidates.length === 1 ? 'The candidate is' : 'The candidates are'} now available on the{' '}
        <b>"Purchased"</b> page, where you can view their contact information.
      </p>

      <div className={unlockStyles.actions}>
        <button type="button" className={unlockStyles.purchased} onClick={handleGoToPurchased}>
          <Icon name="ArrowUpRight" size={16} />
          Purchased
        </button>
      </div>
    </UnlockShell>
  );
};

const BulkActionsToolbar = ({
  selectedCandidates,
  allCandidates,
  onSelectAll,
  onClearSelection,
  onBulkUnlock,
  onBulkRemove,
  creditBalance
}) => {
  const navigate = useNavigate();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  // Each candidate's salary the way the company views salaries: in the chips,
  // and first in the clause with the other basis in brackets.
  const [salaryView] = useSalaryView();

  const selectedCount = selectedCandidates?.length;
  const allSelected = selectedCount === allCandidates?.length && allCandidates?.length > 0;
  const selected = (selectedCandidates || []).map((id) => allCandidates?.find((c) => c?.id === id)).filter(Boolean);
  const one = selectedCount === 1;

  const calculateUnlockCost = () => {
    return selectedCandidates?.reduce((total, candidateId) => {
      const candidate = allCandidates?.find(c => c?.id === candidateId);
      return total + (candidate?.unlockCost || 0);
    }, 0);
  };

  const handleSelectAllChange = () => {
    if (allSelected) {
      onClearSelection();
    } else {
      onSelectAll();
    }
  };

  const handleBulkAction = (type) => {
    // Deciding which candidates to unlock and which to skip when Credits run
    // short isn't ours to make - if the balance can't cover the whole
    // selection, point the company at buying more or unlocking one by one
    // instead of letting the backend pick winners.
    // A balance that hasn't loaded yet is waited for on Confirm unlock.
    if (type === 'unlock' && lacksCredits(unlockCost)) {
      setActionType('insufficientCredits');
      setShowConfirmModal(true);
      return;
    }
    setActionType(type);
    setShowConfirmModal(true);
  };

  const handleGoToCreditManagement = () => {
    cancelBulkAction();
    navigate('/credit-management');
  };

  // The page does the unlock and then shows who got unlocked (BulkUnlockedModal),
  // or a toast when nobody did; this modal just closes either way.
  const confirmBulkAction = async () => {
    if (actionType === 'unlock') {
      setBulkBusy(true);
      try {
        await onBulkUnlock(selectedCandidates);
      } finally {
        setBulkBusy(false);
        cancelBulkAction();
      }
    } else if (actionType === 'remove') {
      onBulkRemove(selectedCandidates);
      setShowConfirmModal(false);
      setActionType(null);
    }
  };

  const cancelBulkAction = () => {
    setShowConfirmModal(false);
    setActionType(null);
  };

  const unlockCost = calculateUnlockCost();
  // "2 × 1 Credit" next to the total, when every profile costs the same.
  const eachCost = selected.length > 1 && selected.every((c) => c?.unlockCost === selected[0]?.unlockCost)
    ? selected[0]?.unlockCost
    : null;

  return (
    <>
      <Unfold when={selectedCount > 0}>
        {selectedCount > 0 && (
          <div className={styles.bulkBar}>
            <div className={styles.bulkLeft}>
              <label className={styles.checkLabel}>
                <input type="checkbox" checked={allSelected} onChange={handleSelectAllChange} />
                {formatNumber(selectedCount)} of {formatNumber(allCandidates?.length ?? 0)} selected
              </label>

              <span className={styles.bulkInfo}>
                {formatNumber(selectedCount)} not unlocked • {formatCredits(unlockCost)} needed
              </span>
            </div>

            <div className={styles.bulkActionsRow}>
              <button
                className={styles.btnPrimary}
                onClick={() => handleBulkAction('unlock')}
              >
                <Icon name="Unlock" size={14} />Unlock all ({formatNumber(unlockCost)})
              </button>

              <button className={styles.btnGhost} onClick={() => handleBulkAction('remove')}>
                <Icon name="Trash2" size={14} />Remove selected
              </button>

              <button className={styles.btnGhostMuted} onClick={onClearSelection}>
                <Icon name="X" size={14} />Cancel
              </button>
            </div>
          </div>
        )}
      </Unfold>

      {showConfirmModal && actionType === 'insufficientCredits' && (
        <UnlockShell labelledBy="insufficientCreditsTitle" onClose={cancelBulkAction}>
          <UnlockHead
            icon="AlertTriangle"
            eyebrow="Not enough Credits"
            title={one ? "Can't unlock this candidate" : `Can't unlock all ${formatNumber(selectedCount)} candidates`}
            titleId="insufficientCreditsTitle"
          />

          <p className={unlockStyles.lead}>
            You have <b>{formatNumber(creditBalance)}</b> {creditWord(creditBalance)}, but unlocking{' '}
            {one ? 'the selected candidate' : `all ${formatNumber(selectedCount)} selected candidates`} needs <b>{formatNumber(unlockCost)}</b>.
          </p>

          <UnlockNote>
            <p>
              You decide who gets unlocked - either unlock candidates one at a time from your bookmarks, or buy more Credits to unlock all of them now.
            </p>
          </UnlockNote>

          <div className={unlockStyles.actions}>
            <button type="button" className={unlockStyles.go} onClick={handleGoToCreditManagement}>
              <Icon name="ShoppingCart" size={18} />
              Buy Credits
            </button>
            <button type="button" className={unlockStyles.cancel} onClick={cancelBulkAction}>Close</button>
          </div>
        </UnlockShell>
      )}

      {showConfirmModal && actionType === 'unlock' && (
        <UnlockShell
          labelledBy="bulkUnlockModalTitle"
          describedBy="bulkUnlockModalReveals"
          onClose={cancelBulkAction}
          busy={bulkBusy}
        >
          <UnlockHead
            eyebrow={one ? 'Unlocking profile' : 'Unlocking profiles'}
            title={`Unlock ${formatNumber(selectedCount)} candidate${one ? '' : 's'}?`}
            titleId="bulkUnlockModalTitle"
            count={selectedCount}
          />

          <div className={unlockStyles.candidate}>
            <ul className={unlockStyles.candList} aria-label="Candidates">
              {selected.map((candidate) => (
                <UnlockCandidate key={candidate.id} as="li" candidate={candidate} salaryView={salaryView} small />
              ))}
            </ul>
            <div className={unlockStyles.rule} />
            <UnlockReveals
              id="bulkUnlockModalReveals"
              label={one ? 'Unlocking reveals' : 'Unlocking reveals, for each candidate'}
            />
          </div>

          <dl className={unlockStyles.rows}>
            <div className={unlockStyles.row}>
              <dt>Price</dt>
              <dd className={unlockStyles.priceSplit}>
                {eachCost != null && (
                  <span className={unlockStyles.priceEach}>{formatNumber(selectedCount)} × {formatCredits(eachCost)}</span>
                )}
                <span className={unlockStyles.price}>{formatCredits(unlockCost)}</span>
              </dd>
            </div>
            <div className={unlockStyles.row}>
              <dt>Balance after</dt>
              <BalanceAfter cost={unlockCost} />
            </div>
          </dl>

          <UnlockNote title="Salary clause">
            <p>
              By unlocking, I accept that{' '}
              <strong>
                the salary stated by {one ? 'the candidate' : 'each candidate'} is the salary minimum that will be offered to them:
              </strong>
            </p>
            <ul className={unlockStyles.clauseList}>
              {selected.map((candidate) => {
                const parts = salaryClauseParts(candidate?.expectedSalary, salaryView);
                return (
                  <li key={candidate.id}>
                    <span className={unlockStyles.clauseDot} aria-hidden="true" />
                    <span>
                      <span className={unlockStyles.clausePos}>{candidate?.position || 'Candidate'}</span>
                      {parts && (
                        <>
                          {' '}<span className={unlockStyles.clauseDash}>—</span>{' '}
                          <strong>{parts.main}</strong>
                          {parts.other && <>{' '}<span className={unlockStyles.clauseOther}>({parts.other})</span></>}
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </UnlockNote>

          <div className={unlockStyles.actions}>
            <button
              type="button"
              className={unlockStyles.go}
              onClick={confirmBulkAction}
              disabled={bulkBusy}
            >
              <Icon name="Unlock" size={18} strokeWidth={2.1} />
              {bulkBusy ? 'Unlocking…' : 'Confirm unlock'}
            </button>
            <button type="button" className={unlockStyles.cancel} onClick={cancelBulkAction} disabled={bulkBusy}>
              Cancel
            </button>
          </div>
        </UnlockShell>
      )}

      {showConfirmModal && actionType === 'remove' && (
        <RemoveConfirm count={selectedCount} onConfirm={confirmBulkAction} onCancel={cancelBulkAction} />
      )}
    </>
  );
};

// "Remove selected": a dialog like the others (focus stays inside, Escape closes). It can't be
// undone, so focus starts on Cancel.
const RemoveConfirm = ({ count, onConfirm, onCancel }) => {
  const ref = useRef(null);
  useDialogFocus(ref, { onClose: onCancel, initialFocus: '[data-dialog-cancel]' });
  const plural = count === 1 ? '' : 's';

  return (
    <div ref={closing} className={styles.overlay} onClick={onCancel}>
      <div
        ref={ref}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulkRemoveTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHead}>
          <div className={`${styles.modalIc} ${styles.danger}`}>
            <Icon name="Trash2" size={22} />
          </div>
          <div>
            <h3 id="bulkRemoveTitle">Remove candidates</h3>
            <p className={styles.modalSub}>
              {formatNumber(count)} selected candidate{plural}
            </p>
          </div>
        </div>

        <div className={styles.modalWarning}>
          <Icon name="AlertTriangle" size={16} />
          <span>
            Are you sure you want to remove {formatNumber(count)} candidate{plural} from your bookmarks? This action cannot be undone.
          </span>
        </div>

        <div className={styles.modalActions}>
          <button type="button" className={`${styles.btnGo} ${styles.danger}`} onClick={onConfirm}>
            Remove
          </button>
          <button type="button" className={styles.btnX} onClick={onCancel} data-dialog-cancel>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default BulkActionsToolbar;
