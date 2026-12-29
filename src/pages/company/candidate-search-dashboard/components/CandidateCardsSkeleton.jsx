import { cn } from 'utils/cn';
import Skeleton, { Bone, BoneCard, BoneLines } from 'components/ui/Skeleton';
import styles from '../styles/candidateCardsSkeleton.module.scss';

const Card = ({ kind }) => (
  <BoneCard className={cn(styles.card, styles[kind])}>
    {kind !== 'search' && <Bone w={170} className={styles.top} />}
    <div className={styles.head}>
      <Bone w={56} h={56} r="50%" />
      <div className={styles.name}>
        <Bone w={150} h={10} />
        <Bone w="78%" h={18} />
        <Bone w={170} />
        <Bone w={128} h={27} r={999} />
      </div>
    </div>
    <Bone h={69} r={14} />
    <div className={styles.tags}>{[57, 92, 68, 74].map((w) => <Bone key={w} w={w} h={28} r={8} />)}</div>
    <BoneLines widths={['100%', '94%', '58%']} className={styles.text} />
    {kind === 'purchased' && <Bone h={184} r={14} />}
    <div className={styles.buttons}>
      <Bone h={48} r={12} />
      <Bone w={48} h={48} r={12} />
    </div>
    {kind === 'purchased' && <Bone w="50%" h={16} className={styles.tracking} />}
  </BoneCard>
);

/** Cards of candidates still loading, in the page's own grid (`className`). `kind`: search, bookmarked or purchased. */
const CandidateCardsSkeleton = ({ kind, count = 6, className }) => (
  <div className={className}>{Array.from({ length: count }, (_, i) => <Card key={i} kind={kind} />)}</div>
);

/** Bookmarked or Purchased under its title while the list loads: the filters, the line above the cards, and the cards. */
export const CandidatesPageSkeleton = ({ kind, label, gridClassName }) => (
  <Skeleton label={label} className={styles.page}>
    {kind === 'purchased' && (
      <BoneCard className={styles.pipeline}>
        <Bone w={150} h={18} />
        <Bone h="auto" r={12} className={styles.stages} />
        <Bone w="62%" />
      </BoneCard>
    )}
    <BoneCard className={styles.filters}>
      <Bone h={40} r={10} className={styles.search} />
      {[113, 105, 122].map((w) => <Bone key={w} w={w} h={40} r={10} />)}
    </BoneCard>
    <div className={styles.above}><Bone w={260} h={16} /><Bone w={182} h={kind === 'purchased' ? 40 : 36} r={10} /></div>
    <CandidateCardsSkeleton kind={kind} className={gridClassName} />
  </Skeleton>
);

export default CandidateCardsSkeleton;
