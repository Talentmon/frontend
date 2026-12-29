import { useState } from 'react';
import { errorText, setCountryGoal } from '../adminApi';
import AdminDialog from '../components/AdminDialog';
import styles from '../components/adminDialog.module.scss';
import { number } from './numbers';

// Mirrors admin-countries.dto.ts on the backend.
const MAX_GOAL = 1_000_000;

/** How many CVs a country should have before Search opens there. It opens nothing by itself. */
const GoalDialog = ({ country: { country, cvs, goal }, onClose, onDone }) => {
  const [value, setValue] = useState(String(goal));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const next = Number(value);
  const refused = next > MAX_GOAL && `At most ${number(MAX_GOAL)}.`;

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await setCountryGoal(country, next));
    } catch (err) {
      setError(errorText(err, 'Could not save the goal. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      icon="Target"
      title={`The goal for ${country}`}
      text="How many CVs it should have before Search opens there. Reaching it opens nothing by itself."
      confirmLabel={busy ? 'Saving…' : 'Save'}
      confirmDisabled={!next || !!refused || next === goal}
      busy={busy}
      error={error || refused}
      onConfirm={save}
      onClose={onClose}
    >
      <div>
        <label className={styles.label} htmlFor="country-goal">CVs <span>(now {number(cvs)})</span></label>
        <div className={styles.row}>
          <input
            id="country-goal"
            className="field"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            disabled={busy}
            aria-invalid={!!refused || undefined}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 7))}
          />
        </div>
      </div>
    </AdminDialog>
  );
};

export default GoalDialog;
