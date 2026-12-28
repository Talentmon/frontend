import { useState } from 'react';
import { REPLY_REPORT_REASONS, REPORT_REASONS } from 'utils/reviewRules';
import { errorText, removeReviewText } from '../adminApi';
import AdminDialog from '../components/AdminDialog';
import styles from '../components/adminDialog.module.scss';
import { afterRemoval, TEXT, textOf } from './texts';

/** Removes a text nobody reported: the review, or the `reply` given. The rule it breaks is what its writer reads. */
const RemoveTextDialog = ({ company, review, reply, onClose, onDone }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const what = textOf(reply);
  const { short, writer } = TEXT[what];
  const second = reply ? reply.rewritten : !!review.rewrittenAt;

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await removeReviewText(review.id, { reason, replyId: reply?.id });
      onDone(what);
    } catch (err) {
      setError(errorText(err, `Could not remove the ${short}. Please try again.`));
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      icon="Trash2"
      danger
      title={`Remove this ${short}?`}
      text={[
        `Only for breaking a rule. It comes off ${company.name}’s profile${reply ? '' : ' and out of its rating'}, and you can’t put it back.`,
        afterRemoval(what, second, review),
      ]}
      confirmLabel={busy ? 'Removing…' : `Remove ${short}`}
      confirmDisabled={!reason}
      busy={busy}
      error={error}
      onConfirm={remove}
      onClose={onClose}
    >
      <fieldset className={styles.choices}>
        <legend className={styles.label}>Which rule does it break? <span>({writer} reads it)</span></legend>
        {(reply ? REPLY_REPORT_REASONS : REPORT_REASONS).map(({ value, label }) => (
          <label key={value}>
            <input type="radio" name="rule" value={value} checked={reason === value} disabled={busy} onChange={() => setReason(value)} />
            {label}
          </label>
        ))}
      </fieldset>
    </AdminDialog>
  );
};

export default RemoveTextDialog;
