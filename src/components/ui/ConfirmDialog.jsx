import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from 'components/AppIcon';
import useDialogFocus from 'hooks/useDialogFocus';
import { closing } from './closing';
import styles from './confirmDialog.module.scss';

/**
 * A yes/no question in the middle of the screen, in place of the browser's own confirm()
 * (which Chrome puts at the top of the window as "localhost says…"). Same look as the
 * other app modals; Escape or a click outside answers no. A "danger" one starts on Cancel.
 */
export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'default', icon, onConfirm, onCancel }) {
  const ref = useRef(null);
  const danger = tone === 'danger';
  useDialogFocus(ref, { onClose: onCancel, initialFocus: danger ? '[data-dialog-cancel]' : '[data-dialog-confirm]' });
  const paragraphs = typeof message === 'string' ? message.split('\n\n') : null;

  return createPortal(
    <div ref={closing} className={styles.overlay} onClick={onCancel}>
      <div
        ref={ref}
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmDialogTitle"
        aria-describedby={message ? 'confirmDialogText' : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.head}>
          <span className={`${styles.icon} ${danger ? styles.danger : ''}`} aria-hidden="true">
            <Icon name={icon || (danger ? 'AlertTriangle' : 'HelpCircle')} size={22} />
          </span>
          <h3 id="confirmDialogTitle" className={styles.title}>{title}</h3>
        </div>
        {message && (
          <div id="confirmDialogText" className={styles.text}>
            {paragraphs ? paragraphs.map((p) => <p key={p}>{p}</p>) : message}
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" className={`${styles.confirm} ${danger ? styles.danger : ''}`} onClick={onConfirm} data-dialog-confirm>
            {confirmLabel}
          </button>
          <button type="button" className={styles.cancel} onClick={onCancel} data-dialog-cancel>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * const [confirmDialog, askConfirm] = useConfirmDialog();
 * if (!(await askConfirm({ title, message, confirmLabel, tone: 'danger' }))) return;
 * …and render {confirmDialog} anywhere in the component.
 */
export function useConfirmDialog() {
  const [question, setQuestion] = useState(null);
  const ask = useCallback((options) => new Promise((resolve) => setQuestion({ ...options, resolve })), []);
  const answer = (yes) => {
    question?.resolve(yes);
    setQuestion(null);
  };
  const { resolve: _resolve, ...options } = question || {};
  const element = question ? <ConfirmDialog {...options} onConfirm={() => answer(true)} onCancel={() => answer(false)} /> : null;
  return [element, ask];
}

export default ConfirmDialog;
