import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { closing } from 'components/ui/closing';
import useDialogFocus from 'hooks/useDialogFocus';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/reorderScopeModal.module.scss';

// The design's mini lists show at most this many cards; a longer list shows its likeness.
const MINI_MAX = 7;

/**
 * Which cards are shown in the mini list: the real ones when the list is short, otherwise
 * MINI_MAX cards with about as many hidden among them as the real list has, spread out.
 * `shownMap`: one true/false per card, in the custom order.
 */
const miniCards = (shownMap) => {
  if (shownMap.length <= MINI_MAX) return shownMap;
  const hidden = shownMap.filter((shown) => !shown).length;
  if (!hidden) return Array(MINI_MAX).fill(true);
  const hiddenN = Math.min(MINI_MAX - 1, Math.max(1, Math.round((MINI_MAX * hidden) / shownMap.length)));
  const spots = new Set(Array.from({ length: hiddenN }, (_, k) => Math.round(((k + 0.5) * MINI_MAX) / hiddenN - 0.5)));
  return Array.from({ length: MINI_MAX }, (_, i) => !spots.has(i));
};

const Grip = () => (
  <svg width="16" height="22" viewBox="0 0 16 22" aria-hidden="true">
    <g fill="currentColor">
      <circle cx="4" cy="4" r="2" />
      <circle cx="4" cy="11" r="2" />
      <circle cx="4" cy="18" r="2" />
      <circle cx="12" cy="4" r="2" />
      <circle cx="12" cy="11" r="2" />
      <circle cx="12" cy="18" r="2" />
    </g>
  </svg>
);

const Option = ({ on, title, text, cards, onPick, onKeyDown }) => (
  <button
    type="button"
    role="radio"
    aria-checked={on}
    tabIndex={on ? 0 : -1}
    className={`${styles.opt} ${on ? styles.optOn : ''}`}
    onClick={onPick}
    onKeyDown={onKeyDown}
  >
    <span className={styles.radio} aria-hidden="true">
      <span className={styles.dot} />
    </span>
    <span className={styles.optText}>
      <span className={styles.optTitle}>{title}</span>
      <span className={styles.optSub}>{text}</span>
    </span>
    <span className={styles.mini} aria-hidden="true">
      {cards.map((shown, i) => (
        <span key={i} className={shown ? styles.miniCard : styles.miniHidden} />
      ))}
    </span>
  </button>
);

/**
 * "Reorder with filters on?" (Bookmarked, per the 2026-12-21 ReorderFiltersModal design): the
 * filters that are on, then a choice — the whole list (the filters pause) or only the cards
 * shown (they trade places among themselves, the hidden ones keep theirs). The button says what
 * was picked; Cancel, ×, Escape and a click outside start nothing.
 * `lines`: [{ label, values }]; `shownMap`: one true/false per card, in the custom order.
 */
const ReorderScopeModal = ({ shown, total, lines, shownMap, onPick, onClose }) => {
  const ref = useRef(null);
  const [pick, setPick] = useState('all');
  useDialogFocus(ref, { onClose, initialFocus: '[role="radio"][aria-checked="true"]' });
  const hidden = total - shown;

  // Arrow keys move between the two choices, as in any radio group.
  const onArrow = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const next = pick === 'all' ? 'some' : 'all';
    setPick(next);
    ref.current?.querySelectorAll('[role="radio"]')[next === 'all' ? 0 : 1]?.focus();
  };

  return createPortal(
    <div ref={closing} className={styles.overlay} onClick={onClose}>
      <div
        ref={ref}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reorderScopeTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div className={styles.head}>
          <span className={styles.icon}>
            <Grip />
          </span>
          <div className={styles.headText}>
            <h2 id="reorderScopeTitle" className={styles.title}>Reorder with filters on?</h2>
            <span className={styles.sub}>
              <strong>{formatNumber(shown)} of {formatNumber(total)}</strong> cards are shown right now.
            </span>
          </div>
        </div>

        <div className={styles.filters}>
          {lines.map((line) => {
            const text = line.values.length > 0 ? `${line.label} · ${line.values.join(', ')}` : line.label;
            return (
              <div key={line.label} className={styles.filterLine} title={text}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 5h16l-6 7.5V19l-4 1.5v-8z" />
                </svg>
                <span className={styles.filterText}>
                  <strong>{line.label}</strong>
                  {line.values.length > 0 && ` · ${line.values.join(', ')}`}
                </span>
              </div>
            );
          })}
        </div>

        <div className={styles.options} role="radiogroup" aria-label="How to reorder">
          <Option
            on={pick === 'all'}
            title={`Reorder all ${formatNumber(total)}`}
            text="Filters pause while you reorder and come back when you save or cancel."
            cards={miniCards(shownMap.map(() => true))}
            onPick={() => setPick('all')}
            onKeyDown={onArrow}
          />
          <Option
            on={pick === 'some'}
            title={`Reorder only these ${formatNumber(shown)}`}
            text={`They trade places among themselves. ${hidden === 1 ? 'The 1 hidden card keeps its spot.' : `The ${formatNumber(hidden)} hidden cards keep their spots.`}`}
            cards={miniCards(shownMap)}
            onPick={() => setPick('some')}
            onKeyDown={onArrow}
          />
        </div>

        <p className={styles.note}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
            <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" />
            <path d="M18.5 14.2A6.5 6.5 0 0 1 21.5 20" />
          </svg>
          The order is one list, shared by your whole team.
        </p>

        <div className={styles.foot}>
          <button type="button" className={styles.cancel} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.cta} onClick={() => onPick(pick === 'all' ? 'all' : 'filtered')}>
            {pick === 'all' ? `Reorder all ${formatNumber(total)}` : `Reorder these ${formatNumber(shown)}`}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ReorderScopeModal;
