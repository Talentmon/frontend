import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import TextareaField from 'components/ui/TextareaField';
import useDialogFocus from 'hooks/useDialogFocus';
import { errorText, hideCandidate } from '../adminApi';
import styles from '../components/formDialog.module.scss';

// Mirrors hide-candidate.dto.ts on the backend.
const REASON_MIN = 3;
const REASON_MAX = 300;

/** Hides a profile that isn't genuine from every company. The candidate is told at once, with the reason written here. */
const HideProfileDialog = ({ candidate, onClose, onDone }) => {
  const ref = useRef(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useDialogFocus(ref, { onClose, disabled: busy, initialFocus: '#hide-reason' });

  const ready = reason.trim().length >= REASON_MIN;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      onDone(await hideCandidate(candidate.id, reason.trim()));
    } catch (err) {
      setError(errorText(err, 'Could not hide the profile. Please try again.'));
      setBusy(false);
    }
  };

  return createPortal(
    <div className={styles.overlay} onClick={busy ? undefined : onClose}>
      <form ref={ref} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="hideProfileTitle" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3 id="hideProfileTitle" className={styles.title}>Hide {candidate.name || 'this profile'} from companies?</h3>
        <p className={styles.sub}>For a profile that isn’t genuine. It leaves Search and every company’s Bookmarked, with their notes on it: showing it again later doesn’t bring those back.</p>
        <p className={styles.sub}>
          {candidate.unlockCount > 0
            ? `${candidate.unlockCount === 1 ? 'The company that unlocked it keeps' : `The ${candidate.unlockCount} companies that unlocked it keep`} the CV.`
            : 'No company has unlocked it.'}{' '}
          The account keeps working.
        </p>

        <label className={styles.label} htmlFor="hide-reason">Reason <span>(the candidate reads it in the bell and on My CV)</span></label>
        <TextareaField
          id="hide-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          limit={REASON_MAX}
          disabled={busy}
          placeholder="The jobs on this CV couldn’t be confirmed."
        />

        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="submit" className={styles.confirm} disabled={!ready || busy}>{busy ? 'Hiding…' : 'Hide the profile'}</button>
          <button type="button" className={styles.cancel} disabled={busy} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

export default HideProfileDialog;
