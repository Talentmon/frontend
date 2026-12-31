import { useState } from 'react';
import Select from 'components/ui/Select';
import TextareaField from 'components/ui/TextareaField';
import { errorText, saveExpense } from '../adminApi';
import AdminDialog from '../components/AdminDialog';
import styles from '../components/adminDialog.module.scss';
import { Segmented } from '../components/PageParts';
import { CATEGORY, KIND, REPEAT } from './expenseWords';
import { centsField, toCents } from 'utils/numbers';

// Mirrors expense.dto.ts on the backend.
const NAME_MAX = 80;
const NOTE_MAX = 300;
const CENTS_MAX = 1_000_000_000;

const options = (labels) => Object.entries(labels).map(([id, label]) => ({ id, label }));
const CATEGORIES = Object.entries(CATEGORY).map(([value, { label }]) => ({ value, label }));
const CURRENCIES = options({ EUR: 'EUR', RSD: 'RSD' });

const today = () => new Date().toLocaleDateString('en-CA');
const START = (expense) => ({
  name: expense?.name ?? '',
  category: expense?.category ?? '',
  kind: expense?.kind ?? 'FIXED',
  repeat: expense?.repeat ?? 'MONTHLY',
  amount: expense ? centsField(expense.amountCents) : '',
  currency: expense?.currency ?? 'EUR',
  startDate: expense?.startDate ?? today(),
  endDate: expense?.endDate ?? '',
  note: expense?.note ?? '',
});

/** Adds something Talentmon pays for, or changes `expense`. One that repeats is typed in once; the app counts every payment. */
const ExpenseDialog = ({ expense, onClose, onDone }) => {
  const [values, setValues] = useState(() => START(expense));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));
  const typed = (key) => (e) => set(key)(e.target.value);

  const { name, category, kind, repeat, amount, currency, startDate, endDate, note } = values;
  const repeats = repeat !== 'ONCE';
  const cents = toCents(amount);
  const wrongAmount = amount.trim() !== '' && (cents === null || cents === 0 || cents > CENTS_MAX);
  const wrongEnd = repeats && endDate && startDate && endDate < startDate;
  const ready = name.trim() && category && cents && !wrongAmount && startDate && !wrongEnd;
  // Changing the amount of one already paid changes what it was in the months behind it too.
  const rewritesPast = expense && expense.repeat !== 'ONCE' && cents !== null && cents !== expense.amountCents;

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const { id } = await saveExpense(expense?.id, { name: name.trim(), category, kind, repeat, amountCents: cents, currency, startDate, endDate: (repeats && endDate) || null, note: note.trim() || null });
      onDone(id);
    } catch (err) {
      setError(errorText(err, 'Could not save the expense. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      icon="Receipt"
      title={expense ? `Edit ${expense.name}` : 'Add an expense'}
      text="VAT and Paddle’s fee on purchases are already taken off, so don’t add those."
      confirmLabel={busy ? 'Saving…' : expense ? 'Save' : 'Add the expense'}
      confirmDisabled={!ready}
      busy={busy}
      error={error}
      onConfirm={save}
      onClose={onClose}
    >
      <div className={styles.fields}>
        <div className={styles.whole}>
          <label className={styles.label} htmlFor="expense-name">What for</label>
          <input id="expense-name" className="field" value={name} onChange={typed('name')} maxLength={NAME_MAX} disabled={busy} autoComplete="off" placeholder="Render hosting" />
        </div>
        <div>
          <label className={styles.label} htmlFor="expense-category">Category</label>
          <Select id="expense-category" options={CATEGORIES} value={category} onChange={set('category')} disabled={busy} placeholder="Pick one" />
        </div>
        <div>
          <span className={styles.label}>Fixed or variable</span>
          <Segmented label="Fixed or variable" options={options(KIND)} value={kind} onChange={set('kind')} />
        </div>
        <div>
          <label className={styles.label} htmlFor="expense-amount">Amount</label>
          <input id="expense-amount" className="field" inputMode="decimal" value={amount} onChange={typed('amount')} maxLength={12} disabled={busy} autoComplete="off" placeholder={centsField(1990)} aria-invalid={wrongAmount || undefined} />
        </div>
        <div>
          <span className={styles.label}>Currency</span>
          <Segmented label="Currency" options={CURRENCIES} value={currency} onChange={set('currency')} />
        </div>
        {(wrongAmount || currency === 'RSD' || rewritesPast) && (
          <p className={wrongAmount ? styles.error : styles.said} role="status">
            {wrongAmount
              ? `Type the amount like 1250 or ${centsField(125050)}.`
              : rewritesPast
                ? 'This changes the amount in the months behind you too. If only the price went up, set the last day here and add the new price as another expense.'
                : 'It is turned into euros at the rate of the day you type it in, and stays that way.'}
          </p>
        )}
        <div className={styles.whole}>
          <span className={styles.label}>How often</span>
          <Segmented label="How often" options={options(REPEAT)} value={repeat} onChange={set('repeat')} />
        </div>
        <div>
          <label className={styles.label} htmlFor="expense-start">{repeats ? 'First paid on' : 'Paid on'}</label>
          <input id="expense-start" className="field" type="date" min="2000-01-01" max="2099-12-31" value={startDate} onChange={typed('startDate')} disabled={busy} />
        </div>
        {repeats && (
          <div>
            <label className={styles.label} htmlFor="expense-end">Last day <span>(empty: it goes on)</span></label>
            <input id="expense-end" className="field" type="date" min={startDate || '2000-01-01'} max="2099-12-31" value={endDate} onChange={typed('endDate')} disabled={busy} aria-invalid={!!wrongEnd || undefined} />
          </div>
        )}
        {wrongEnd && <p className={styles.error} role="status">The last day can’t be before the first.</p>}
        <div className={styles.whole}>
          <label className={styles.label} htmlFor="expense-note">Note <span>(optional)</span></label>
          <TextareaField id="expense-note" value={note} onChange={typed('note')} limit={NOTE_MAX} disabled={busy} />
        </div>
      </div>
    </AdminDialog>
  );
};

export default ExpenseDialog;
