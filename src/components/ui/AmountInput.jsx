import { useLayoutEffect, useRef, useState } from 'react';
import { formatNumber } from 'utils/numbers';

const digitsOf = (text) => text.replace(/\D/g, '');
const isSeparator = (char) => !!char && /\D/.test(char);

/**
 * A whole amount, its thousands apart already while it's typed; `onChange` gets the bare digits, '' when it's empty.
 * `maxDigits`: one more isn't taken. `--chars` is how long it is, for a font that fits the field.
 */
const AmountInput = ({ value, onChange, maxDigits, ...rest }) => {
  const ref = useRef(null);
  // How many digits were behind the cursor at the last edit: the separators move, the cursor stays by its digit.
  const [edit, setEdit] = useState(null);
  const digits = digitsOf(String(value ?? ''));
  const shown = digits && formatNumber(Number(digits));

  useLayoutEffect(() => {
    if (!edit || document.activeElement !== ref.current) return;
    let at = shown.length;
    for (let left = edit.behind; left > 0 && at > 0; at -= 1) if (!isSeparator(shown[at - 1])) left -= 1;
    ref.current.setSelectionRange(at, at);
  }, [edit, shown]);

  const handleChange = (e) => {
    const { value: text, selectionStart } = e.target;
    const next = digitsOf(text).replace(/^0+(?=\d)/, '');
    setEdit({ behind: digitsOf(text.slice(selectionStart)).length });
    if (next.length <= maxDigits) onChange(next);
  };

  // Backspace and Delete by a separator take the digit on its other side; it alone would come right back.
  const handleKeyDown = (e) => {
    const { selectionStart: at, selectionEnd } = e.target;
    if (at !== selectionEnd) return;
    if (e.key === 'Backspace' && isSeparator(shown[at - 1])) e.target.setSelectionRange(at - 1, at - 1);
    if (e.key === 'Delete' && isSeparator(shown[at])) e.target.setSelectionRange(at + 1, at + 1);
  };

  return (
    <input
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      style={{ '--chars': Math.max(shown.length, 1) }}
      value={shown}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      {...rest}
    />
  );
};

export default AmountInput;
