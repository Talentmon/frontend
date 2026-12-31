import { useState } from 'react';
import TextareaField from 'components/ui/TextareaField';
import { correctCompanyCredits, count, errorText } from '../adminApi';
import AdminDialog from '../components/AdminDialog';
import styles from '../components/adminDialog.module.scss';
import { Segmented } from '../components/PageParts';
import { formatNumber } from 'utils/numbers';

// Mirrors correct-credits.dto.ts on the backend.
const MAX_CREDITS = 500;
const REASON_MIN = 3;
const REASON_MAX = 300;

const DIRECTIONS = [
  { id: 'add', label: 'Add' },
  { id: 'off', label: 'Take off' },
];

/**
 * Adds or takes off credits by hand. The company is told at once, in its bell and its History, with the reason
 * written here. The server refuses if the balance has moved since the page loaded: `onStale` loads it again, and
 * the dialog stays open with the new one.
 */
const CorrectBalanceDialog = ({ company, balance, onClose, onStale, onDone }) => {
  const [direction, setDirection] = useState('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const n = Number(amount);
  const adding = direction === 'add';
  const refused = n > MAX_CREDITS
    ? `At most ${formatNumber(MAX_CREDITS)} at a time.`
    : !adding && n > balance && `There ${balance === 1 ? 'is' : 'are'} only ${formatNumber(balance)} to take off.`;
  const reasonLength = reason.trim().length;

  const save = async () => {
    setBusy(true);
    setError('');
    const signed = adding ? n : -n;
    try {
      const result = await correctCompanyCredits(company.id, { amount: signed, reason: reason.trim(), expectedBalance: balance });
      onDone(signed, result.balance);
    } catch (err) {
      setError(errorText(err, 'Could not save the correction. Please try again.'));
      setBusy(false);
      if (err?.response?.status === 409) onStale();
    }
  };

  const verb = adding ? 'Add' : 'Take off';
  return (
    <AdminDialog
      icon="Scale"
      title="Correct the balance"
      text={`${company.name} has ${count(balance, 'credit')}. For a billing error: this isn’t a purchase, so it doesn’t change the revenue.`}
      confirmLabel={busy ? 'Saving…' : `${verb} ${n > 0 ? count(n, 'credit') : 'credits'}`}
      confirmDisabled={!n || !!refused || reasonLength < REASON_MIN}
      busy={busy}
      error={error}
      onConfirm={save}
      onClose={onClose}
    >
      <div className={styles.row}>
        <Segmented label="Add or take off" options={DIRECTIONS} value={direction} onChange={setDirection} />
        <input
          className="field"
          inputMode="numeric"
          autoComplete="off"
          aria-label="Number of credits"
          placeholder="Number of credits"
          value={amount}
          disabled={busy}
          aria-invalid={!!refused || undefined}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 4))}
        />
      </div>
      {refused
        ? <p className={styles.error} role="status">{refused}</p>
        : <div className={styles.result} role="status">Balance: {formatNumber(balance)}{n > 0 && <> → <b>{formatNumber(adding ? balance + n : balance - n)}</b></>}</div>}
      <div>
        <label className={styles.label} htmlFor="correct-reason">Reason <span>(the company reads it in its bell and History)</span></label>
        <TextareaField
          id="correct-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          limit={REASON_MAX}
          disabled={busy}
          placeholder="You were charged on 3 December, but the credits didn’t arrive."
        />
        <p className={styles.hint}>{reasonLength > 0 && reasonLength < REASON_MIN && `At least ${REASON_MIN} characters.`}</p>
      </div>
    </AdminDialog>
  );
};

export default CorrectBalanceDialog;
