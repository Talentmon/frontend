import Skeleton, { Bone, BoneLines } from 'components/ui/Skeleton';
import { cn } from 'utils/cn';
import styles from './cvLoading.module.scss';

/** The CV while it loads, where this browser has no copy of it yet. `card`: on its own white card (My CV). */
const CvLoading = ({ card }) => (
  <Skeleton label="Loading your CV…" className={cn(styles.cv, card && styles.card)}>
    <div className={styles.head}>
      <Bone w={104} h={104} r="50%" />
      <BoneLines widths={['46%', '30%', '64%']} h={14} gap={14} />
    </div>
    {[4, 3, 5].map((lines, i) => (
      <div key={i} className={styles.section}>
        <Bone w={150} h={16} />
        <BoneLines widths={['96%', '88%', '93%', '90%', '52%'].slice(-lines)} gap={12} />
      </div>
    ))}
  </Skeleton>
);

export default CvLoading;
