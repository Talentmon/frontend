import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import TextareaField from 'components/ui/TextareaField';
import useDialogFocus from 'hooks/useDialogFocus';
import { correctCompanyCredits, errorText } from '../adminApi';
import styles from '../components/formDialog.module.scss';

// Mirrors correct-credits.dto.ts on the backend.
const MAX_CREDITS = 500;
const REASON_MIN = 3;
const REASON_MAX = 300;

const credits = (n) => `${n} ${n === 1 ? 'credit' : 'credits'}`;

/**
 * Adds or takes off credits by hand. The company is told at once, in its bell and its History, with the reason
 * written here. The server refuses if the balance has moved since the page loaded: `onStale` loads it again, and
 * the dialog stays open with the new one.
 */
const CorrectBalanceDialog = ({ company, balance, onClose, onStale, onDone }) => {
  const ref = useRef(null);
  const [adding, setAdding] = useState(true);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useDialogFocus(ref, { onClose, disabled: busy, initialFocus: '#correct-amount' });

  const n = Number(amount);
  const tooMany = n > MAX_CREDITS;
  const belowZero = !adding && n > balance;
  const after = adding ? balance + n : balance - n;
  const ready = n > 0 && !tooMany && !belowZero && reason.trim().length >= REASON_MIN;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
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

  return createPortal(
    <div className={styles.overlay} onClick={busy ? undefined : onClose}>
      <form ref={ref} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="correctBalanceTitle" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3 id="correctBalanceTitle" className={styles.title}>Correct the balance</h3>
        <p className={styles.sub}>{company.name} has {credits(balance)}. For a billing error: this isn’t a purchase, so it doesn’t change the revenue.</p>

        <div className={styles.row}>
          <div className={styles.seg} role="group" aria-label="Add or take off">
            {[[true, 'Add'], [false, 'Take off']].map(([value, label]) => (
              <button key={label} type="button" className={adding === value ? styles.on : undefined} aria-pressed={adding === value} disabled={busy} onClick={() => setAdding(value)}>{label}</button>
            ))}
          </div>
          <label className={styles.amount} htmlFor="correct-amount">
            <input
              id="correct-amount"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={amount}
              disabled={busy}
              aria-invalid={tooMany || belowZero || undefined}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
            <span>{n === 1 ? 'credit' : 'credits'}</span>
          </label>
        </div>
        <p className={`${styles.after} ${tooMany || belowZero ? styles.bad : ''}`} role="status">
          {tooMany && `At most ${MAX_CREDITS} at a time.`}
          {belowZero && !tooMany && `There are only ${balance} to take off.`}
          {!tooMany && !belowZero && n > 0 && <>Balance: {balance} → <b>{after}</b></>}
        </p>

        <label className={styles.label} htmlFor="correct-reason">Reason <span>(the company reads it in its bell and History)</span></label>
        <TextareaField
          id="correct-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          limit={REASON_MAX}
          disabled={busy}
          placeholder="You were charged on 3 December, but the credits didn’t arrive."
        />

        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="submit" className={styles.confirm} disabled={!ready || busy}>
            {busy ? 'Saving…' : n > 0 ? `${adding ? 'Add' : 'Take off'} ${credits(n)}` : `${adding ? 'Add' : 'Take off'} credits`}
          </button>
          <button type="button" className={styles.cancel} disabled={busy} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

export default CorrectBalanceDialog;
