import { closing } from 'components/ui/closing';
import styles from '../styles/myRatings.module.scss';

/** What was just done, with an action beside it (Undo), for as long as there is a `msg`. */
const Toast = ({ msg, actionLabel, onAction, onDismiss }) => (
  <div className={styles.toastHost} aria-live="polite" aria-atomic="true">
    {msg && (
      <div ref={closing} className={styles.toast} role="status">
        <span>{msg}</span>
        {actionLabel && (
          <button type="button" className={styles.toastAction} onClick={() => { onDismiss(); onAction?.(); }}>
            {actionLabel}
          </button>
        )}
      </div>
    )}
  </div>
);

export default Toast;
