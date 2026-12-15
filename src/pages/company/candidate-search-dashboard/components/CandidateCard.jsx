import { forwardRef, useEffect, useRef } from 'react';
import Icon from 'components/AppIcon';
import { richTextToPlain } from 'utils/richText';
import { CardAvatar, CardIdentity, CardStats, MatchRing, RingAvatar, SkillsRow, StatusBadge, UnsaveMark } from './CandidateCardParts';
import styles from '../styles/dashboard.module.scss';

// Resting the pointer this long on a card starts loading its CV, so Preview opens on it at once.
const PREFETCH_HOVER_MS = 200;

const CandidateCard = forwardRef(({
  candidate,
  viewMode = 'grid',
  onBookmark,
  onUnlock,
  onPreview = () => {},
  // Starts loading the whole CV ahead of Preview (Search; the cards carry only what they show).
  onPrefetch = null,
  isBookmarked = false,
  isPurchased = false,
  isActive = false
}, ref) => {
  const prefetchTimer = useRef(null);
  useEffect(() => () => clearTimeout(prefetchTimer.current), []);
  const prefetchProps = onPrefetch
    ? {
        onMouseEnter: () => {
          clearTimeout(prefetchTimer.current);
          prefetchTimer.current = setTimeout(() => onPrefetch(candidate?.id), PREFETCH_HOVER_MS);
        },
        onMouseLeave: () => clearTimeout(prefetchTimer.current),
        // Tabbing into the card (its buttons) counts too.
        onFocus: () => onPrefetch(candidate?.id)
      }
    : {};

  const handleBookmarkClick = (e) => {
    e?.stopPropagation();
    onBookmark(candidate?.id);
  };

  const handleUnlockClick = (e) => {
    e?.stopPropagation();
    onUnlock(candidate?.id);
  };

  const handlePreviewClick = (e) => {
    e?.stopPropagation();
    onPreview(candidate?.id);
  };

  const isList = viewMode === 'list';
  const matchScore = candidate?.matchScore;
  const skills = candidate?.skills || [];
  const bookmarkLabel = isBookmarked ? 'Remove from bookmarks' : 'Bookmark candidate';

  const avatar = <CardAvatar candidate={candidate} unlocked={isPurchased} />;
  // Each card glides to its new place when the filters are shown or hidden (index.jsx).
  const transitionStyle = { viewTransitionName: `search-card-${candidate?.id}` };
  const statusBadge = <StatusBadge searchStatus={candidate?.searchStatus} />;
  const stats = <CardStats candidate={candidate} salaryFirst={!isList} />;
  const skillsRow = skills.length > 0 && <SkillsRow skills={skills} />;

  // The summary is the CV editor's rich text: a few plain lines here, formatted in the CV.
  const desc = <p className={styles.scDesc}>{richTextToPlain(candidate?.description)}</p>;

  // extraClass: the grid's Unlock keeps its own width (.scPrimaryFixed).
  const renderPrimaryButton = (extraClass = '') => isPurchased ? (
    <button className={`${styles.scPrimary} ${styles.done}`} onClick={handlePreviewClick}>
      <Icon name="Eye" size={18} />
      View profile
    </button>
  ) : (
    <button onClick={handleUnlockClick} className={`${styles.scPrimary} ${extraClass}`}>
      <Icon name="Unlock" size={18} />
      Unlock profile
    </button>
  );

  if (isList) {
    return (
      <div ref={ref} {...prefetchProps} style={transitionStyle} className={`${styles.card} ${styles.scCard} ${styles.scListCard} ${isPurchased ? styles.unlocked : ''} ${isActive ? styles.active : ''}`}>
        {/* Main: avatar (match ring around it), identity and the stats strip
            on one row, then skills and the description */}
        <div className={styles.scListMain}>
          <div className={styles.scListTop}>
            <RingAvatar candidate={candidate} unlocked={isPurchased} score={matchScore} />
            <div className={styles.scInfo}>
              <CardIdentity candidate={candidate} unlocked={isPurchased} oneLineTitle titleRunOn={false} />
            </div>
            {stats}
          </div>
          {skillsRow}
          {desc}
        </div>

        {/* Side: the status at the top, preview / save / unlock at the bottom */}
        <div className={styles.scListSide}>
          {statusBadge}
          <div className={styles.scListBtns}>
            {!isPurchased && (
              <button onClick={handlePreviewClick} className={`${styles.scTextBtn} ${styles.scPreviewBtn} ${isActive ? styles.active : ''}`} title="Preview CV" aria-pressed={isActive}>
                <Icon name="Eye" size={19} />
                Preview
              </button>
            )}
            <button onClick={handleBookmarkClick} className={`${styles.scTextBtn} ${styles.scSaveBtn} ${isBookmarked ? styles.on : ''}`} title={bookmarkLabel}>
              <Icon name="Bookmark" size={19} style={isBookmarked ? { fill: 'currentColor' } : undefined} />
              {isBookmarked ? 'Saved' : 'Save'}
              {isBookmarked && <UnsaveMark />}
            </button>
            {renderPrimaryButton()}
          </div>
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div ref={ref} {...prefetchProps} style={transitionStyle} className={`${styles.card} ${styles.scCard} ${isPurchased ? styles.unlocked : ''} ${isActive ? styles.active : ''}`}>
      {/* Header: avatar, name/role/meta/status, match ring */}
      <div className={styles.scHead}>
        {avatar}

        <div className={styles.scInfo}>
          <CardIdentity candidate={candidate} unlocked={isPurchased} oneLineTitle />
          {statusBadge}
        </div>

        {matchScore != null && <MatchRing score={matchScore} />}
      </div>

      {stats}
      {skillsRow}
      {desc}

      {/* Actions: Unlock, "Preview" (the eye) and a square bookmark */}
      <div className={styles.scActions}>
        {renderPrimaryButton(styles.scPrimaryFixed)}
        {!isPurchased && (
          <button onClick={handlePreviewClick} className={`${styles.scIconBtn} ${styles.scPreviewBtn} ${styles.scPreviewWide} ${isActive ? styles.active : ''}`} aria-pressed={isActive}>
            <Icon name="Eye" size={19} />
            {/* " CV" drops on the narrowest phones (.scPreviewCv) */}
            <span>Preview<span className={styles.scPreviewCv}> CV</span></span>
          </button>
        )}
        <button
          onClick={handleBookmarkClick}
          className={`${styles.scIconBtn} ${styles.scSaveBtn} ${styles.scSquareBtn} ${isBookmarked ? styles.on : ''}`}
          aria-label={bookmarkLabel}
          title={bookmarkLabel}
        >
          <Icon name="Bookmark" size={18} style={isBookmarked ? { fill: 'currentColor' } : undefined} />
          {isBookmarked && <UnsaveMark />}
        </button>
      </div>
    </div>
  );
});

CandidateCard.displayName = 'CandidateCard';

export default CandidateCard;
