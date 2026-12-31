import Select from 'components/ui/Select';
import { NUMBER_FORMATS } from 'utils/numbers';
import { Hint } from './FormBits';
import styles from '../styles/company.module.scss';

/** Settings → Language and region: how numbers are written for this login (company, candidate and admin Settings). */
const NumberFormatField = ({ value, onChange, hint }) => (
  <div className={styles.field}>
    <span className={styles.flabel}>Number format</span>
    <Select aria-label="Number format" value={value} onChange={onChange} options={NUMBER_FORMATS} />
    <Hint>{hint}</Hint>
  </div>
);

export default NumberFormatField;
