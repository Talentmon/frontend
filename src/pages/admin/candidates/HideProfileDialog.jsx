import { useState } from 'react';
import TextareaField from 'components/ui/TextareaField';
import { errorText, hideCandidate } from '../adminApi';
import AdminDialog from '../components/AdminDialog';
import styles from '../components/adminDialog.module.scss';

// Mirrors hide-candidate.dto.ts on the backend.
const REASON_MIN = 3;
const REASON_MAX = 300;

/** Hides a profile that isn't genuine from every company. The candidate is told at once, with the reason written here. */
const HideProfileDialog = ({ candidate, onClose, onDone }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const unlocks = candidate.unlockCount;
  const reasonLength = reason.trim().length;

  const hide = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await hideCandidate(candidate.id, reason.trim()));
    } catch (err) {
      setError(errorText(err, 'Could not hide the profile. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      icon="EyeOff"
      danger
      title={`Hide ${candidate.name || 'this candidate'} from companies?`}
      text={[
        'For a profile that isn’t genuine. It leaves Search and every company’s Bookmarked, with their notes on it: showing it again later doesn’t bring those back.',
        `${unlocks === 0 ? '' : unlocks === 1 ? 'The company that unlocked it keeps the CV. ' : `The ${unlocks} companies that unlocked it keep the CV. `}The account keeps working.`,
      ]}
      confirmLabel={busy ? 'Hiding…' : 'Hide the profile'}
      confirmDisabled={reasonLength < REASON_MIN}
      busy={busy}
      error={error}
      onConfirm={hide}
      onClose={onClose}
    >
      <div>
        <label className={styles.label} htmlFor="hide-reason">Reason <span>(the candidate reads it in the bell and on My CV)</span></label>
        <TextareaField
          id="hide-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          limit={REASON_MAX}
          disabled={busy}
          placeholder="The jobs on this CV couldn’t be confirmed."
        />
        <p className={styles.hint}>{reasonLength > 0 && reasonLength < REASON_MIN && `At least ${REASON_MIN} characters.`}</p>
      </div>
    </AdminDialog>
  );
};

export default HideProfileDialog;
