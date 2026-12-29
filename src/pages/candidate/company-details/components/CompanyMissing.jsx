import { Link } from 'react-router';
import PageState from './PageState';
import styles from '../styles/companyDetails.module.scss';

/** In the company's place: there is no such company any more, or it only couldn't be loaded (`error`: what came back). */
const CompanyMissing = ({ error, onRetry }) => {
  if ([400, 404].includes(error?.response?.status)) {
    return (
      <PageState>
        <h2 className={styles.stateTitle}>Company not found</h2>
        <Link to="/company-list" className={styles.ghostBtn}>Back to company list</Link>
      </PageState>
    );
  }
  return (
    <PageState>
      <h2 className={styles.stateTitle}>Couldn’t load the company</h2>
      <p className={styles.stateText}>Check your connection and try again.</p>
      <button type="button" className={styles.ghostBtn} onClick={onRetry}>Try again</button>
    </PageState>
  );
};

export default CompanyMissing;
