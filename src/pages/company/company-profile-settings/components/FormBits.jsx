import Icon from 'components/AppIcon';
import useSlidingThumb from 'hooks/useSlidingThumb';
import styles from '../styles/company.module.scss';

/** Red line under a field, with an alert icon. Renders nothing without a message. */
export const FieldError = ({ id, children }) =>
  children ? (
    <span id={id} className={styles.ferr}>
      <Icon name="AlertCircle" size={13} strokeWidth={2.2} />
      {children}
    </span>
  ) : null;

/** Grey line under a field; `info` adds the small info icon in front. */
export const Hint = ({ info = false, children }) => (
  <span className={styles.fhint}>
    {info && <Icon name="Info" size={13} />}
    <span>{children}</span>
  </span>
);

/** The checkbox under a form's password fields: one for all of them (the login page has its own, in its look). */
export const ShowPassword = ({ on, onChange }) => (
  <div className={styles.pwShow}>
    <label className={styles.pwOthers}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className={`${styles.bCheck} ${on ? styles.checked : ''}`}><Icon name="Check" size={12} strokeWidth={3.4} /></span>
      Show password
    </label>
  </div>
);

/** A row of buttons, one of which is on (Net / Gross, Per month / Per year, the admin's Prelaunch / Live). */
export const Segmented = ({ labelledBy, options, value, onChange, invalid = false, disabled = false }) => (
  <div ref={useSlidingThumb(value)} className={`${styles.seg}${invalid ? ` ${styles.segInvalid}` : ''}`} role="radiogroup" aria-labelledby={labelledBy}>
    {options.map((option) => {
      const on = value === option.value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={on}
          disabled={disabled}
          className={`${styles.segBtn}${on ? ` ${styles.segOn}` : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

/** Small mono label with a rule after it, over a group of fields (Company, Location, Password…). */
export const Group = ({ label, children, grid = true }) => (
  <fieldset className={styles.group}>
    <legend className={styles.legend}><span>{label}</span></legend>
    {grid ? <div className={styles.form2}>{children}</div> : children}
  </fieldset>
);
