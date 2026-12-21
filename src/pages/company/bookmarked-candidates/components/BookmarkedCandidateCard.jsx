import { useRef } from 'react';
import Icon from 'components/AppIcon';
import { richTextToPlain } from 'utils/richText';
import {
  CardAvatar,
  CardIdentity,
  CardStats,
  MatchRing,
  SkillsRow,
  StatusBadge
} from '../../candidate-search-dashboard/components/CandidateCardParts';
import CandidateNotes, { NotesButton } from '../../candidate-search-dashboard/components/CandidateNotes';
import dashboardStyles from '../../candidate-search-dashboard/styles/dashboard.module.scss';
import { shortDate } from 'utils/formatDate';
import styles from '../styles/bookmarked.module.scss';

const BookmarkedCandidateCard = ({
  candidate,
  onRemoveBookmark,
  onUnlockProfile,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onPreviewCandidate,
  isActive = false,
  isNotesOpen = false,
  onToggleNotes,
  reorderMode = false,
  selectionMode = false
}) => {
  const notes = candidate?.notes || [];
  const isUnlocked = !!candidate?.isPurchased;
  // In select mode a click anywhere on the card selects it, and while reordering the whole card
  // is what you drag (user, 2026-12-21), so the card's own buttons step aside in both.
  const mutedClass = selectionMode || reorderMode ? styles.mutedInSelect : '';
  const skipTab = selectionMode || reorderMode ? -1 : undefined;
  // Reorder and select: no hover lift — in reorder only the handle moves things, in select the slot shows hover.
  const stillClass = reorderMode || selectionMode
    ? `${styles.stillCard} ${!isUnlocked && !isActive ? styles.stillCardPlain : ''}`
    : '';
  const skills = candidate?.skills || [];
  const noteFieldId = `note-${candidate?.id}`;
  const notesId = `notes-${candidate?.id}`;
  const notesBtnRef = useRef(null);

  // Escape in the notes field closes them and hands focus back to the button.
  const closeNotes = () => {
    onToggleNotes?.();
    notesBtnRef.current?.focus();
  };

  const handlePreviewClick = () => {
    onPreviewCandidate?.(candidate?.id);
  };

  return (
    <article className={`${dashboardStyles.card} ${dashboardStyles.scCard} ${styles.bmCard} ${isUnlocked ? dashboardStyles.unlocked : ''} ${isActive ? dashboardStyles.active : ''} ${stillClass}`}>
      {/* Top row: who saved it and when (left) + remove (right) */}
      <div className={styles.cardTop}>
        <p className={`${styles.savedBy} ${reorderMode || selectionMode ? styles.savedByShifted : ''}`}>
          <Icon name="Bookmark" size={14} className={styles.savedIcon} />
          <span>
            Saved on {shortDate(candidate?.bookmarkedDate)}{candidate?.bookmarkedBy && <> by <strong>{candidate.bookmarkedBy}</strong></>}
          </span>
        </p>

        {/* A teammate's personal bookmark: only they can remove it (it can still be unlocked). */}
        {candidate?.canRemove !== false && (
          <button
            onClick={() => onRemoveBookmark(candidate?.id)}
            className={`${styles.bcRemove} ${mutedClass}`}
            tabIndex={skipTab}
            title="Remove from saved"
            aria-label="Remove from saved"
          >
            <Icon name="X" size={18} />
          </button>
        )}
      </div>

      {/* Header: avatar, name/role/meta/status, match ring */}
      <div className={dashboardStyles.scHead}>
        <CardAvatar candidate={candidate} unlocked={isUnlocked} />

        <div className={dashboardStyles.scInfo}>
          <CardIdentity candidate={candidate} unlocked={isUnlocked} />
          <StatusBadge searchStatus={candidate?.searchStatus} />
        </div>

        {candidate?.matchScore != null && <MatchRing score={candidate?.matchScore} />}
      </div>

      <CardStats candidate={candidate} salaryFirst />
      {skills.length > 0 && <SkillsRow skills={skills} />}
      <p className={dashboardStyles.scDesc}>{richTextToPlain(candidate?.description)}</p>

      {/* Actions, as on Search's grid card but split 45 / rest / 15: Unlock,
          "Preview CV" (the eye), notes (.bmActions) */}
      <div className={`${dashboardStyles.scActions} ${styles.bmActions} ${mutedClass}`}>
        {!isUnlocked ? (
          <>
            <button
              className={`${dashboardStyles.scPrimary} ${dashboardStyles.scPrimaryFixed} ${styles.primaryBtn}`}
              // Not disabled without Credits: as on Search, it opens Top up saying why.
              onClick={() => onUnlockProfile(candidate?.id)}
              tabIndex={skipTab}
            >
              <Icon name="Unlock" size={18} />
              Unlock profile
            </button>
            <button
              onClick={handlePreviewClick}
              className={`${dashboardStyles.scIconBtn} ${dashboardStyles.scPreviewBtn} ${dashboardStyles.scPreviewWide} ${isActive ? dashboardStyles.active : ''}`}
              aria-pressed={isActive}
              tabIndex={skipTab}
            >
              <Icon name="Eye" size={19} />
              {/* " CV" drops on the narrowest phones (.scPreviewCv) */}
              <span>Preview<span className={dashboardStyles.scPreviewCv}> CV</span></span>
            </button>
          </>
        ) : (
          <button
            className={`${dashboardStyles.scPrimary} ${dashboardStyles.done}`}
            onClick={handlePreviewClick}
            tabIndex={skipTab}
          >
            <Icon name="Eye" size={18} />
            View profile
          </button>
        )}
        <NotesButton
          ref={notesBtnRef}
          variant="sheet"
          count={notes.length}
          isOpen={isNotesOpen}
          onClick={onToggleNotes}
          className={styles.notesBtn}
          label={notes.length ? `Notes, ${notes.length}` : 'Add a note'}
          controls={notesId}
          tabIndex={skipTab}
        />
      </div>

      {/* Notes: a grey band under the card, opened with the notes button */}
      <div className={`${styles.notesWrap} ${isNotesOpen ? styles.open : ''}`}>
        <div className={styles.notesInner}>
          <section id={notesId} aria-label="Notes" className={styles.notesBand}>
            <CandidateNotes
              notes={notes}
              fieldId={noteFieldId}
              isOpen={isNotesOpen}
              onClose={closeNotes}
              onAdd={(text) => onAddNote(candidate?.id, text)}
              onEdit={(noteId, text) => onEditNote(candidate?.id, noteId, text)}
              onDelete={(noteId) => onDeleteNote(candidate?.id, noteId)}
              tabIndex={skipTab}
            />
          </section>
        </div>
      </div>
    </article>
  );
};

export default BookmarkedCandidateCard;
