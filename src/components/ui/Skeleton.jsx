import { useState } from 'react';
import { cn } from 'utils/cn';
import styles from './skeleton.module.scss';

/** One grey shape: `w` and `h` its size, `r` its corners. `dark`: on something dark. */
export const Bone = ({ w = '100%', h = 12, r = 6, dark, className, style }) => (
  <i className={cn(styles.bone, dark && styles.dark, className)} style={{ width: w, height: h, borderRadius: r, ...style }} />
);

/** Lines of text, one for each width. */
export const BoneLines = ({ widths = ['100%', '92%', '64%'], h = 11, gap = 10, className }) => (
  <span className={cn(styles.lines, className)} style={{ gap }}>
    {widths.map((w, i) => <Bone key={i} w={w} h={h} />)}
  </span>
);

/** A white card with whatever bones go in it, as tall as the real one (`h`). */
export const BoneCard = ({ h, className, children }) => (
  <div className={cn(styles.card, className)} style={{ height: h }}>{children}</div>
);

/** Rows of a list: a picture (`icon`: its size, `round` for people), two lines, and something at the end (`end`: its width). */
export const BoneRows = ({ rows = 3, icon = 38, round, end = 64, h = 62 }) => Array.from({ length: rows }, (_, i) => (
  <div key={i} className={styles.row} style={{ minHeight: h }}>
    {icon > 0 && <Bone w={icon} h={icon} r={round ? '50%' : 10} />}
    <BoneLines widths={[['46%', '30%'], ['38%', '34%'], ['52%', '26%']][i % 3]} />
    {end > 0 && <Bone w={end} h={14} />}
  </div>
));

/**
 * A number in a card that is already there: a grey shape until it's loaded (`ready`), then it fades in. After a failed
 * load it's ready too, with a "—". `dark`: on a dark card.
 */
export const BoneValue = ({ as: Tag = 'span', ready, w = 44, h = '0.75em', dark, className, children, ...rest }) => {
  const [late] = useState(!ready); // what was there from the start doesn't fade
  return (
    <Tag className={cn(className, ready && late && styles.came)} {...rest}>
      {ready ? children : <span className={styles.value}><Bone w={w} h={h} dark={dark} /></span>}
    </Tag>
  );
};

/**
 * Grey shapes in the place of what is still loading, on its first load; as big as what comes, so nothing moves then.
 * A quick answer never shows them. `className` lays them out; `label` is for screen readers.
 *
 * `part`: only a part of what's under the tabs (a list in one of its cards). A tab isn't kept waiting for that.
 *
 * As the `fallback` of a ContentSwap it melts into the content. A list that loads again (another filter) keeps its old
 * rows, faded, instead: there ContentSwap gets no children meanwhile. The gold ring is only for opening a CV.
 */
const Skeleton = ({ label = 'Loading…', part, className, children }) => (
  <div data-loading={part ? undefined : ''} className={cn(styles.skeleton, className)}>
    <span role="status" className={styles.label}>{label}</span>
    {children}
  </div>
);

export default Skeleton;
