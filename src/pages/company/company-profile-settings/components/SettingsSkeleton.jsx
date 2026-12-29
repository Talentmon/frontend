import Skeleton, { Bone, BoneLines } from 'components/ui/Skeleton';
import styles from '../styles/company.module.scss';

const Card = ({ fields }) => (
  <div className={styles.card}>
    <div className={styles.secHead}>
      <Bone w={44} h={44} r={12} />
      <BoneLines widths={['34%', '58%']} />
    </div>
    <div className={styles.skelFields}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i}>
          <Bone w={96} className={styles.skelLabel} />
          <Bone h={42} r={10} />
        </div>
      ))}
    </div>
  </div>
);

/** A tab of Settings (company and admin) while the page's data loads: two cards of fields. */
const SettingsSkeleton = ({ label = 'Loading your settings…' }) => (
  <Skeleton label={label} className={styles.stack}>
    <Card fields={6} />
    <Card fields={4} />
  </Skeleton>
);

export default SettingsSkeleton;
