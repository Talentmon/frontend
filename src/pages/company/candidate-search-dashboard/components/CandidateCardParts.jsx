import { useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import Image from 'components/AppImage';
import { hasPhoto, initialsOf } from 'utils/personInitials';
import { formatSalaryAmount, salaryForView, useSalaryView } from 'lib/salaryView';
import styles from '../styles/dashboard.module.scss';

// Pieces of the candidate card shared by Search (CandidateCard) and
// Bookmarked (BookmarkedCandidateCard), so both cards stay one design.

const workArrangementIcons = {
  Remote: 'Laptop',
  Hybrid: 'ArrowLeftRight',
  'On-site': 'Building2'
};

// The card's "Notice period" stat. No notice period reads "None" here; the CV
// still says "Available Immediately" (cvHelpers.js).
const noticeLabels = {
  immediately: 'None',
  '2-weeks': '2 weeks',
  '1-month': '1 month',
  '3-months': '3 months'
};

const statusConfig = {
  active: { title: 'Actively searching' },
  open: { title: 'Open to offers' },
  off: { title: 'Not looking', tone: styles.statusOff }
};

const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

const MatchDial = ({ score }) => (
  <div className={styles.scRingDial}>
    <svg viewBox="0 0 58 58" aria-hidden="true">
      <circle cx="29" cy="29" r={RING_R} className={styles.scRingTrack} />
      <circle
        cx="29"
        cy="29"
        r={RING_R}
        className={styles.scRingFill}
        strokeDasharray={RING_C}
        strokeDashoffset={RING_C * (1 - Math.min(score, 100) / 100)}
      />
    </svg>
    <span className={styles.scRingValue}>{score}%</span>
  </div>
);

/**
 * On a saved candidate's bookmark button: the small round red X its hover shows
 * (a click removes the bookmark; the button's own label says so). Card and CV preview.
 */
export const UnsaveMark = () => (
  <span className={styles.scUnsave} aria-hidden="true">
    <Icon name="X" size={11} strokeWidth={3} />
  </span>
);

/** Grid card's match score: the ring with "MATCH" under it. */
export const MatchRing = ({ score }) => (
  <div className={styles.scRing}>
    <MatchDial score={score} />
    <span className={styles.scRingLabel}>match</span>
  </div>
);

// One line of skill tags: as many as fit, then "+N more" for the rest. The
// count is only a hint (not a toggle) — the full list is in the CV preview.
// A hidden copy of every tag is measured to work out how many fit.
export const SkillsRow = ({ skills }) => {
  const rowRef = useRef(null);
  const measureRef = useRef(null);
  const [visible, setVisible] = useState(skills.length);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;

    const fit = () => {
      const tags = Array.from(measure.children);
      const more = tags.pop();
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const moreWidth = gap + parseFloat(getComputedStyle(more).marginLeft) + more.offsetWidth;
      let used = 0;
      let count = 0;
      for (let i = 0; i < tags.length; i += 1) {
        used += (i ? gap : 0) + tags[i].offsetWidth;
        const needed = used + (i < tags.length - 1 ? moreWidth : 0);
        if (needed > row.clientWidth) break;
        count = i + 1;
      }
      setVisible(Math.max(1, count));
    };

    fit();
    // The measured copy also resizes once the web font loads.
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [skills]);

  const hidden = skills.length - visible;

  return (
    <div ref={rowRef} className={styles.scSkills}>
      {skills.slice(0, visible).map((skill, index) => (
        <span key={index} className={styles.scTag}>{skill}</span>
      ))}
      {hidden > 0 && <span className={styles.scMore}>+{hidden} more</span>}

      <div ref={measureRef} className={styles.scSkillsMeasure} aria-hidden="true">
        {skills.map((skill, index) => (
          <span key={index} className={styles.scTag}>{skill}</span>
        ))}
        <span className={styles.scMore}>+{skills.length} more</span>
      </div>
    </div>
  );
};

/**
 * Photo once unlocked; until then a silhouette with a lock badge (the padlock
 * is the badge's background image, $lock-badge-bg in dashboard.module.scss).
 */
export const CardAvatar = ({ candidate, unlocked }) => (
  <div className={styles.scAvatar}>
    {unlocked ? (
      hasPhoto(candidate?.avatar)
        ? <Image src={candidate?.avatar} alt={candidate?.name} />
        : <span className={styles.scAvatarInitials} aria-hidden="true">{initialsOf(candidate?.name)}</span>
    ) : (
      <>
        <Icon name="User" size={32} strokeWidth={1.6} />
        <span className={styles.scLockBadge} aria-hidden="true" />
      </>
    )}
  </div>
);

/**
 * The list row's avatar: the match ring around it with the % in a pill at its
 * foot, and the lock badge top right until unlocked. Without a match (no Match
 * filters) the avatar takes the ring's whole circle.
 */
export const RingAvatar = ({ candidate, unlocked, score }) => {
  const hasScore = score != null;
  const filled = hasScore ? RING_C * (Math.min(Math.max(score, 0), 100) / 100) : 0;

  return (
    <div
      className={`${styles.scRingAvatar} ${hasScore ? '' : styles.noScore}`}
      title={hasScore ? 'Match: how well this candidate fits your search' : undefined}
    >
      {hasScore && (
        <svg className={styles.scRingAvatarRing} viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r={RING_R} className={styles.scRingAvatarTrack} />
          {filled > 0 && (
            <circle
              cx="28"
              cy="28"
              r={RING_R}
              className={styles.scRingAvatarFill}
              strokeDasharray={`${filled} ${RING_C}`}
              transform="rotate(-90 28 28)"
            />
          )}
        </svg>
      )}
      <div className={styles.scRingAvatarFace}>
        {unlocked ? (
          <Image src={candidate?.avatar} alt={candidate?.name} />
        ) : (
          <Icon name="User" size={22} strokeWidth={1.8} />
        )}
      </div>
      {!unlocked && <span className={styles.scRingAvatarLock} aria-hidden="true" />}
      {hasScore && (
        <span className={styles.scRingAvatarPct}>
          <span className={styles.srText}>Match </span>
          <span className={styles.scRingAvatarNum}>{score}</span>
          <span className={styles.scRingAvatarSign}>%</span>
        </span>
      )}
    </div>
  );
};

/**
 * The position on one line, cut with "…" (Search's grid and list cards). In the
 * grid card, resting on a cut one runs it on over the match ring to the card's
 * edge; one still cut there also gets a tooltip with the whole title. `runOn`
 * false (list row, where the stats strip sits beside it): no run-on, a cut
 * title just gets the tooltip. The styles do the hover; this only measures
 * whether the title is cut, and how far it may run (--title-room).
 */
const OneLineTitle = ({ text, runOn = true }) => {
  const wrapRef = useRef(null);
  const titleRef = useRef(null);
  const [fit, setFit] = useState({ cut: false, long: false, room: 0 });

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const title = titleRef.current;
    // .scInfo, then .scHead: the room is its gap and the match ring.
    const head = runOn ? wrap.parentElement?.parentElement : null;
    let live = true;

    const measure = () => {
      if (!live) return;
      const box = wrap.clientWidth;
      const full = title.scrollWidth;
      const room = head ? Math.max(0, Math.round(head.getBoundingClientRect().right - wrap.getBoundingClientRect().right)) : 0;
      const next = { cut: full > box, long: full > box + room, room };
      setFit((prev) => (prev.cut === next.cut && prev.long === next.long && prev.room === next.room ? prev : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    // The width of the text changes once the web font is in.
    document.fonts?.ready.then(measure);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [text, runOn]);

  return (
    <div
      ref={wrapRef}
      className={styles.scTitleWrap}
      data-cut={fit.cut ? '' : undefined}
      data-long={fit.long ? '' : undefined}
      style={{ '--title-room': `${fit.room}px` }}
    >
      <h3 ref={titleRef} className={`${styles.scTitle} ${styles.scTitleOneLine}`}>{text}</h3>
      {fit.long && <span className={styles.scTitleTip} aria-hidden="true">{text}</span>}
    </div>
  );
};

/**
 * Name (pills until unlocked), role and location/work arrangement.
 * `oneLineTitle`: the position on one line (Search's cards), else up to two;
 * `titleRunOn` false keeps a cut one from running on (list row).
 */
export const CardIdentity = ({ candidate, unlocked, oneLineTitle = false, titleRunOn = true }) => {
  const workArrangement = candidate?.workArrangement || (candidate?.jobType?.includes('remote') ? 'Remote' : 'On-site');

  return (
    <>
      {unlocked ? (
        <span className={styles.scName}>{candidate?.name}</span>
      ) : (
        <span className={styles.scNamePills} aria-hidden="true">
          <i />
          <i />
        </span>
      )}
      {oneLineTitle ? (
        <OneLineTitle text={candidate?.position} runOn={titleRunOn} />
      ) : (
        <h3 className={styles.scTitle}>{candidate?.position}</h3>
      )}
      <div className={styles.scMeta}>
        {candidate?.location && (
          <span><Icon name="MapPin" size={15} />{candidate?.location}</span>
        )}
        <span><Icon name={workArrangementIcons?.[workArrangement] || 'Laptop'} size={15} />{workArrangement}</span>
      </div>
    </>
  );
};

export const StatusBadge = ({ searchStatus }) => {
  const status = statusConfig?.[searchStatus] || statusConfig?.active;

  return (
    <span className={`${styles.statusBadge} ${status?.tone || ''}`}>
      <span className={styles.pulse} />
      <span className={styles.statusTitle}>{status?.title}</span>
    </span>
  );
};

/**
 * Experience · Salary minimum · Notice period strip. Grid cards pass
 * `salaryFirst` to lead with the salary; the list row keeps experience first.
 */
export const CardStats = ({ candidate, salaryFirst = false }) => {
  const experience = candidate?.experience;
  // Net or gross, per month or per year: the view picked in the Salary filter.
  const [salaryView] = useSalaryView();
  const salary = salaryForView(candidate?.expectedSalary, salaryView);

  const experienceStat = (
    <div className={styles.scStat}>
      <span className={styles.scStatK}>Experience</span>
      <span className={styles.scStatV}>{experience} {experience === 1 ? 'year' : 'years'}</span>
    </div>
  );
  const salaryStat = (
    <div className={styles.scStat}>
      <span className={styles.scStatK}>Salary minimum</span>
      {/* Just the amount, never broken ("RSD 230,000"). Net/gross and month/year are the
          same for every card, so the results line above the list says it once. */}
      <span className={styles.scStatV}>
        <span className={styles.scStatAmount}>{salary ? formatSalaryAmount(salary) : '—'}</span>
      </span>
    </div>
  );

  return (
    <div className={styles.scStats}>
      {salaryFirst ? salaryStat : experienceStat}
      {salaryFirst ? experienceStat : salaryStat}
      <div className={styles.scStat}>
        <span className={styles.scStatK}>Notice period</span>
        <span className={styles.scStatV}>{noticeLabels?.[candidate?.availability] || candidate?.availability || '—'}</span>
      </div>
    </div>
  );
};
