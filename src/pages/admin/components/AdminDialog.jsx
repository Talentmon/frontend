import { useCallback, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { closing } from 'components/ui/closing';
import Icon from 'components/AppIcon';
import useDialogFocus from 'hooks/useDialogFocus';
import { cn } from 'utils/cn';
import styles from './adminDialog.module.scss';

/**
 * The admin's dialog, in the middle of the screen: an icon, the question, what follows from it (`text`, one paragraph
 * or several), and below, if it is a form, its fields (`children`). Cancel is at the left. `danger` for what can't be
 * taken back; that one opens on Cancel, unless it is a form. `busy` while the answer is on its way.
 */
const AdminDialog = ({ icon, title, text = [], danger, confirmLabel, confirmDisabled, busy, error, onConfirm, onClose, children }) => {
  const ref = useRef(null);
  const titleId = useId();
  const textId = useId();
  useDialogFocus(ref, { onClose, disabled: busy, initialFocus: children ? 'input, textarea' : danger ? '[data-dialog-cancel]' : '[data-dialog-confirm]' });
  const submit = (e) => {
    e.preventDefault();
    if (!busy && !confirmDisabled) onConfirm();
  };

  return createPortal(
    // On mouse down: a drag that started in a field and ended outside isn't a click beside the dialog.
    <div ref={closing} className={cn('admin-dialog', styles.overlay)} onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form ref={ref} className={styles.dialog} role={children ? 'dialog' : 'alertdialog'} aria-modal="true" aria-labelledby={titleId} aria-describedby={textId} onSubmit={submit}>
        <div className={styles.head}>
          <span className={cn(styles.icon, danger && styles.red)} aria-hidden="true"><Icon name={icon} size={21} /></span>
          <div>
            <h2 id={titleId}>{title}</h2>
            <div id={textId}>{[text].flat().filter(Boolean).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
          </div>
        </div>
        {children}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="button" disabled={busy} onClick={onClose} data-dialog-cancel>Cancel</button>
          <button type="submit" className={danger ? styles.danger : styles.confirm} disabled={busy || confirmDisabled} data-dialog-confirm>{confirmLabel}</button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

/**
 * const [dialog, confirm] = useAdminConfirm();
 * if (!(await confirm({ icon, title, text, confirmLabel, danger }))) return;
 * …with {dialog} anywhere on the page.
 */
export function useAdminConfirm() {
  const [question, setQuestion] = useState(null);
  const confirm = useCallback((options) => new Promise((resolve) => setQuestion({ options, resolve })), []);
  const answer = (yes) => {
    question.resolve(yes);
    setQuestion(null);
  };
  const dialog = question && <AdminDialog {...question.options} onConfirm={() => answer(true)} onClose={() => answer(false)} />;
  return [dialog, confirm];
}

export default AdminDialog;
