import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import { cn } from 'utils/cn';
import styles from './adminToast.module.scss';

const ToastContext = createContext(() => {});

/**
 * `const toast = useAdminToast()`: toast(text) for what worked, toast.failed(text) for what didn't, which is red and
 * stays longer. It floats at the bottom of the screen, wherever the page is scrolled to, and outlives a page change.
 */
export const useAdminToast = () => useContext(ToastContext);

export const AdminToastProvider = ({ children }) => {
  const [message, setMessage] = useState(null);
  const timer = useRef(null);

  const show = useCallback((text, failed) => {
    clearTimeout(timer.current);
    setMessage({ text, failed });
    timer.current = setTimeout(() => setMessage(null), failed ? 8000 : 4000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [toast] = useState(() => Object.assign((text) => show(text, false), { failed: (text) => show(text, true) }));

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {message && (
        <div ref={closing} className={cn(styles.toast, message.failed && styles.failed)} role={message.failed ? 'alert' : 'status'}>
          <Icon name={message.failed ? 'TriangleAlert' : 'CircleCheck'} size={19} aria-hidden="true" />
          <span>{message.text}</span>
        </div>
      )}
    </ToastContext.Provider>
  );
};
