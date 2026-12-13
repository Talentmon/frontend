import styles from '../styles/companyDetails.module.scss';

/** The page while it loads, or when the company isn't there. */
const PageState = ({ children }) => (
  <div className={styles.page}>
    <main className={styles.main}>
      <div className={styles.state}>{children}</div>
    </main>
  </div>
);

export default PageState;
