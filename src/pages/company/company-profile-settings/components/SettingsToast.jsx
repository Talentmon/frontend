import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import styles from '../styles/company.module.scss';

/**
 * The answer to a change in Settings (company, candidate and admin):
 * `const [toast, fireToast] = useSettingsToast()`, with `toast` anywhere on the page. It floats at the bottom of
 * the screen, so it's seen wherever the page is scrolled to. fireToast(text) is for what worked and
 * fireToast(text, 'error') for what didn't: red, and on screen longer.
 */
export const useSettingsToast = () => {
  const [message, setMessage] = useState(null);
  const timer = useRef(null);

  const fireToast = useCallback((text, tone = 'ok') => {
    clearTimeout(timer.current);
    setMessage({ text, failed: tone === 'error' });
    timer.current = setTimeout(() => setMessage(null), tone === 'error' ? 8000 : 4000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toast = message && (
    <div ref={closing} className={message.failed ? `${styles.toast} ${styles.toastError}` : styles.toast} role={message.failed ? 'alert' : 'status'}>
      <Icon name={message.failed ? 'AlertCircle' : 'CheckCircle'} size={20} />
      <span>{message.text}</span>
    </div>
  );
  return [toast, fireToast];
};
