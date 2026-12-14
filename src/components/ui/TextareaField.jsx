import { forwardRef } from 'react';
import { cn } from 'utils/cn';
import AutoTextarea from './AutoTextarea';
import styles from './textareaField.module.scss';

/**
 * A text box with its character count under it, past a thin line: the field
 * starts at three lines and grows a line at a time (AutoTextarea).
 * `limit` is the count's maximum; with `strict` (default) the field also stops
 * there, without it the count turns red past it and the form says why it waits.
 */
const TextareaField = forwardRef(({ limit, strict = true, invalid = false, className, value = '', ...props }, ref) => {
  const length = value?.length || 0;
  const over = length > limit;
  const near = !over && length > limit * 0.9;
  return (
    <div className={cn(styles.box, invalid && styles.invalid, props.disabled && styles.disabled, className)}>
      <AutoTextarea
        ref={ref}
        className={styles.input}
        value={value}
        maxLength={strict ? limit : undefined}
        aria-invalid={invalid || undefined}
        {...props}
      />
      <div className={styles.foot}>
        <span className={cn(styles.count, near && styles.near, over && styles.over)} aria-live="polite">
          <span className={styles.meter} aria-hidden="true">
            <span style={{ width: `${Math.min(100, (length / limit) * 100)}%` }} />
          </span>
          {length} / {limit}
        </span>
      </div>
    </div>
  );
});

TextareaField.displayName = 'TextareaField';

export default TextareaField;
