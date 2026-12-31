import React, { useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import {
  CardAvatar,
  CardIdentity,
  CardStats,
  SkillsRow,
  StatusBadge
} from '../../candidate-search-dashboard/components/CandidateCardParts';
import CandidateNotes, { NotesButton } from '../../candidate-search-dashboard/components/CandidateNotes';
import dashboardStyles from '../../candidate-search-dashboard/styles/dashboard.module.scss';
import { shortDate } from 'utils/formatDate';
import { richTextToPlain } from 'utils/richText';
import ContactDetails from './ContactDetails';
import HiringForField from './HiringForField';
import HireTracking from './HireTracking';
import styles from '../styles/purchased.module.scss';

// Same card as Bookmarked (shared CandidateCardParts and notes), with the
// notes button where the match ring would be, "Hiring for", the contact details and Hire tracking.
const PurchasedProfileCard = React.forwardRef(({
  profile,
  onStatusChange,
  onCvDownload,
  isMakingPdf = false,
  onViewDetails,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onSaveHiringFor,
  positionSuggestions = [],
  isActive = false
}, ref) => {
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const notesBtnRef = useRef(null);

  const notes = profile?.notes || [];
  const skills = profile?.skills || [];
  const notesId = `notes-${profile?.id}`;

  // Escape in the notes field closes them and hands focus back to the button.
  const closeNotes = () => {
    setIsNotesOpen(false);
    notesBtnRef.current?.focus();
  };

  return (
    <article
      ref={ref}
      className={`${dashboardStyles.card} ${dashboardStyles.scCard} ${dashboardStyles.unlocked} ${isActive ? `${dashboardStyles.active} ${styles.pcActive}` : ''} ${styles.pcCard}`}
    >
      {/* Who unlocked it and when ("by" only for a team), and the position they are considered for */}
      <div className={styles.cardTop}>
        <p className={styles.unlockedBy}>
          <Icon name="Unlock" size={14} className={styles.unlockedIcon} />
          <span>
            Unlocked on {shortDate(profile?.unlockedDate)}{profile?.unlockedBy && <> by <strong>{profile.unlockedBy}</strong></>}
          </span>
        </p>
        <HiringForField
          id={`hiring-for-${profile?.id}`}
          value={profile?.hiringFor}
          suggestions={positionSuggestions}
          onSave={(text) => onSaveHiringFor(profile?.id, text)}
        />
      </div>

      {/* Header: avatar, name/role/meta/status, notes button */}
      <div className={dashboardStyles.scHead}>
        <CardAvatar candidate={profile} unlocked />

        <div className={dashboardStyles.scInfo}>
          <CardIdentity candidate={profile} unlocked />
          <StatusBadge searchStatus={profile?.searchStatus} />
        </div>

        <NotesButton
          ref={notesBtnRef}
          variant="sheet"
          count={notes.length}
          isOpen={isNotesOpen}
          onClick={() => setIsNotesOpen(!isNotesOpen)}
          className={styles.headNotesBtn}
          label={notes.length ? `Notes, ${notes.length}` : 'Add a note'}
          controls={notesId}
        />
      </div>

      {/* Notes: a cream panel under the header, opened with the notes button */}
      <div className={`${styles.notesWrap} ${isNotesOpen ? styles.open : ''}`}>
        <div className={styles.notesInner}>
          <section id={notesId} aria-label="Notes" className={styles.notesPanel}>
            <CandidateNotes
              notes={notes}
              fieldId={`note-${profile?.id}`}
              isOpen={isNotesOpen}
              onClose={closeNotes}
              onAdd={(text) => onAddNote(profile?.id, text)}
              onEdit={(noteId, text) => onEditNote(profile?.id, noteId, text)}
              onDelete={(noteId) => onDeleteNote(profile?.id, noteId)}
            />
          </section>
        </div>
      </div>

      <CardStats candidate={profile} salaryFirst />
      {skills.length > 0 && <SkillsRow skills={skills} />}
      <p className={`${dashboardStyles.scDesc} ${styles.pcDesc}`}>{richTextToPlain(profile?.description)}</p>

      <ContactDetails id={`contact-${profile?.id}`} email={profile?.email} phone={profile?.phone} linkedin={profile?.linkedin} />

      <div className={dashboardStyles.scActions}>
        <button className={dashboardStyles.scPrimary} onClick={() => onViewDetails(profile?.id)}>
          <Icon name="FileText" size={18} />
          Open CV
        </button>
        <button
          className={`${dashboardStyles.scIconBtn} ${dashboardStyles.scSaveBtn} ${styles.downloadBtn}`}
          onClick={() => onCvDownload(profile?.id)}
          aria-label="Download PDF"
          aria-busy={isMakingPdf}
          title="Download PDF"
        >
          <Icon name={isMakingPdf ? 'Loader2' : 'Download'} size={19} className={isMakingPdf ? styles.spin : ''} />
        </button>
      </div>

      {/* Hire tracking: a bar across the bottom of the card; opened, the stepper that sets the status */}
      <HireTracking
        id={profile?.id}
        status={profile?.recruitmentStatus}
        statusBeforeReject={profile?.statusBeforeReject}
        onChange={(status) => onStatusChange(profile?.id, status)}
      />
    </article>
  );
});

PurchasedProfileCard.displayName = 'PurchasedProfileCard';

export default PurchasedProfileCard;
