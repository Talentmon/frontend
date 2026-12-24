import { useRef } from 'react';
import { cn } from 'utils/cn';
import styles from './codeInput.module.scss';

const LENGTH = 6;

/** Every box filled in (`value` as CodeInput gives it). */
export const isFullCode = (value) => value.length === LENGTH && /^\d+$/.test(value);

/**
 * The 6-digit code from an email, one box per digit. A digit moves to the next
 * box, Backspace goes back through them, and a pasted or autofilled code fills
 * them all. `value` is the digits in order, with a space for a box emptied
 * before the last one, so the rest stay where they are.
 */
const CodeInput = ({ id, label, labelClassName, value, onChange, invalid = false, autoFocus = false }) => {
  const boxes = useRef([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => (value[i] || '').trim());
  const firstEmpty = digits.indexOf('');

  const focusBox = (i) => boxes.current[Math.max(0, Math.min(i, LENGTH - 1))]?.focus();

  const save = (next) => onChange(next.map((d) => d || ' ').join('').trimEnd());

  // Into a filled box: replaces from there. Into an empty one: from the first empty box.
  const write = (i, text) => {
    const start = text.length >= LENGTH ? 0 : digits[i] ? i : firstEmpty;
    const added = text.slice(0, LENGTH - start);
    save(digits.map((d, at) => added[at - start] || d));
    focusBox(start + added.length);
  };

  const clear = (i) => save(digits.map((d, at) => (at === i ? '' : d)));

  // onInput, not onChange: React skips onChange when the same digit is typed over itself.
  const handleInput = (i, raw) => {
    const typed = raw.replace(/\D/g, '');
    if (!raw) clear(i);
    else if (typed.length === 2 && digits[i]) write(i, typed[0] === digits[i] ? typed[1] : typed[0]);
    else if (typed) write(i, typed);
  };

  const handleKeyDown = (e, i) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const target = digits[i] ? i : Math.max(0, i - 1);
      clear(target);
      focusBox(target);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      focusBox(e.key === 'ArrowLeft' ? i - 1 : i + 1);
    }
  };

  return (
    <>
      <label className={labelClassName} htmlFor={id}>{label}</label>
      <div className={styles.boxes} role="group" aria-label={label}>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { boxes.current[i] = el; }}
            id={i === 0 ? id : undefined}
            // code-digit: left out of the phones' 16px rule in index.css, these are bigger.
            className={cn('code-digit', styles.box, digit && styles.filled, invalid && styles.invalid)}
            type="text"
            inputMode="numeric"
            // No maxLength: a phone's autofill puts the whole code into the first box.
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            autoFocus={autoFocus && i === 0}
            aria-invalid={invalid || undefined}
            aria-label={`Digit ${i + 1} of ${LENGTH}`}
            // One Tab stop for the whole code.
            tabIndex={i === (firstEmpty === -1 ? LENGTH - 1 : firstEmpty) ? 0 : -1}
            value={digit}
            onInput={(e) => handleInput(i, e.currentTarget.value)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            onPaste={(e) => {
              e.preventDefault();
              const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
              if (pasted) write(i, pasted);
            }}
            onMouseDown={(e) => {
              // A click on any empty box starts where the code continues.
              if (digit || i === firstEmpty) return;
              e.preventDefault();
              focusBox(firstEmpty);
            }}
          />
        ))}
      </div>
    </>
  );
};

export default CodeInput;
