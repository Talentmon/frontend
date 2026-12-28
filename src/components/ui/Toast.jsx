import Icon from 'components/AppIcon';
import { closing } from './closing';
import styles from './toast.module.scss';

/** The answer to what was just done, at the bottom of the screen for as long as there is a `message` (the company pages). */
const Toast = ({ message, failed = false }) => (message ? (
  <div ref={closing} className={styles.toast} role="status">
    <Icon name={failed ? 'AlertCircle' : 'CheckCircle2'} size={17} />
    <span>{message}</span>
  </div>
) : null);

export default Toast;
