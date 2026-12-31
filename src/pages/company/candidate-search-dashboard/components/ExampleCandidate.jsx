import { useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import { richTextToPlain } from 'utils/richText';
import ContactDetails from '../../purchased-profiles/components/ContactDetails';
import { EXAMPLE_CANDIDATE, EXAMPLE_UNLOCKED } from '../exampleCandidate';
import CandidateCard from './CandidateCard';
import { CardAvatar, CardIdentity, CardStats, SkillsRow, StatusBadge } from './CandidateCardParts';
import styles from '../styles/dashboard.module.scss';
import s from '../styles/prelaunch.module.scss';

// The card's parts, in the order they are on it.
const NOTES = [
  { icon: 'Target', name: 'Match', text: 'How well the candidate fits your filters.' },
  { icon: 'Unlock', name: 'Unlock profile', text: 'Shows the name and contact details for 1 Credit. You then offer at least their salary minimum.' },
  { icon: 'Eye', name: 'Preview CV', text: 'The whole CV, without the name, contact details and employers. Free.' },
  { icon: 'Bookmark', name: 'Bookmark', text: 'Saves the candidate for later. Free.' },
];

/** On the card's top edge. */
export const ExampleTag = () => <span className={s.exampleTag}>Example</span>;

/** The same card once unlocked, as on Purchased: the name, the initials and the contact details. */
const UnlockedCard = ({ candidate, isActive, onOpenCv }) => (
  <article className={`${styles.card} ${styles.scCard} ${styles.unlocked} ${isActive ? styles.active : ''}`}>
    <p className={s.unlockedNote}>
      <Icon name="Unlock" size={14} />
      Example unlocked, no Credit spent
    </p>
    <div className={styles.scHead}>
      <CardAvatar candidate={candidate} unlocked />
      <div className={styles.scInfo}>
        <CardIdentity candidate={candidate} unlocked />
        <StatusBadge searchStatus={candidate.searchStatus} />
      </div>
    </div>
    <CardStats candidate={candidate} salaryFirst />
    <SkillsRow skills={candidate.skills} />
    <p className={styles.scDesc}>{richTextToPlain(candidate.description)}</p>
    <ContactDetails id="contact-example" email={candidate.email} phone={candidate.phone} linkedin={candidate.linkedin} textOnly />
    <div className={styles.scActions}>
      <button type="button" className={styles.scPrimary} onClick={onOpenCv}>
        <Icon name="FileText" size={18} />
        Open CV
      </button>
    </div>
  </article>
);

/** What the card's parts are, as tall as the locked card beside it. Unlocked, the card grows and this stays as it was. */
const Notes = ({ unlocked }) => {
  const ref = useRef(null);
  const [height, setHeight] = useState();

  useLayoutEffect(() => {
    if (unlocked) return undefined;
    const list = ref.current;
    const observer = new ResizeObserver(() => setHeight(list.getBoundingClientRect().height));
    observer.observe(list);
    return () => observer.disconnect();
  }, [unlocked]);

  return (
    <ul ref={ref} className={s.exampleNotes} style={unlocked ? { alignSelf: 'start', minHeight: height } : undefined}>
      {NOTES.map((note) => (
        <li key={note.name}>
          <p className={s.noteName}>
            <span className={s.noteIcon} aria-hidden="true"><Icon name={note.icon} size={20} strokeWidth={1.9} /></span>
            {note.name}
          </p>
          <p className={s.noteText}>{note.text}</p>
        </li>
      ))}
    </ul>
  );
};

/**
 * What Search shows, on one made-up candidate, with a word on each button. The buttons work, on this page only:
 * nothing is saved and no Credits are spent. What is on comes from useExampleCandidate, as does the CV drawer's.
 */
const ExampleCandidate = ({ saved, unlocked, previewed, onSave, onUnlock, onPreview, onHide, autoFocus = false }) => (
  <section className={s.example} aria-labelledby="example-title">
    <div className={s.exampleHead}>
      <div>
        <h2 id="example-title">This is how a candidate looks</h2>
        <p>This person is made up. Try the buttons: nothing is saved and no Credits are spent.</p>
      </div>
      <button type="button" className={s.exampleToggle} onClick={onHide} autoFocus={autoFocus}>
        <Icon name="EyeOff" size={18} strokeWidth={1.9} />
        Hide example
      </button>
    </div>

    <div className={s.exampleBody}>
      <div className={s.exampleCard}>
        <ExampleTag />
        <ContentSwap id={unlocked}>
          {unlocked ? (
            <UnlockedCard candidate={EXAMPLE_UNLOCKED} isActive={previewed} onOpenCv={onPreview} />
          ) : (
            <CandidateCard
              candidate={EXAMPLE_CANDIDATE}
              isBookmarked={saved}
              isActive={previewed}
              onBookmark={onSave}
              onUnlock={onUnlock}
              onPreview={onPreview}
            />
          )}
        </ContentSwap>
      </div>

      <Notes unlocked={unlocked} />
    </div>
  </section>
);

export default ExampleCandidate;
