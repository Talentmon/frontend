import { useState } from 'react';
import TextareaField from 'components/ui/TextareaField';
import { errorText } from '../adminApi';
import AdminDialog from './AdminDialog';
import styles from './adminDialog.module.scss';

// Mirrors hide-candidate.dto.ts, suspend-company.dto.ts and delete-account-by-admin.dto.ts on the backend.
const REASON_MIN = 3;
const REASON_MAX = 300;

/**
 * A step against an account that needs a reason (`readBy` says who reads it). `action(reason)` does it; its answer goes
 * to `onDone`, and what went wrong stays in the dialog. `typed`: a word to type back first, for what can't be undone.
 * The rest is AdminDialog's.
 */
const ReasonDialog = ({ readBy, placeholder, typed, confirmLabel, busyLabel, failed, action, onDone, ...dialog }) => {
  const [reason, setReason] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const length = reason.trim().length;

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await action(reason.trim()));
    } catch (err) {
      setError(errorText(err, failed));
      setBusy(false);
    }
  };

  return (
    <AdminDialog {...dialog} danger confirmLabel={busy ? busyLabel : confirmLabel} confirmDisabled={length < REASON_MIN || (!!typed && word.trim() !== typed)} busy={busy} error={error} onConfirm={confirm}>
      <div>
        <label className={styles.label} htmlFor="reason">Reason <span>({readBy})</span></label>
        <TextareaField id="reason" value={reason} onChange={(e) => setReason(e.target.value)} limit={REASON_MAX} disabled={busy} placeholder={placeholder} />
        <p className={styles.hint}>{length > 0 && length < REASON_MIN && `At least ${REASON_MIN} characters.`}</p>
      </div>
      {typed && (
        <div>
          <label className={styles.label} htmlFor="typed">Type {typed} to confirm</label>
          <div className={styles.row}><input id="typed" className="field" value={word} onChange={(e) => setWord(e.target.value)} disabled={busy} autoComplete="off" spellCheck={false} /></div>
        </div>
      )}
    </AdminDialog>
  );
};

export default ReasonDialog;
