import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import styles from '../styles/purchased.module.scss';

const STAGES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interviewed', label: 'Interviewed' },
  { value: 'hired', label: 'Hired' }
];

// Each status's tone (bg / text / dot), as CSS variables.
const TONE = {
  new: 'toneNew',
  contacted: 'toneContacted',
  interviewed: 'toneInterviewed',
  hired: 'toneHired',
  rejected: 'toneRejected'
};

/**
 * Hire tracking on the Purchased card (the 2026-11-30 "Unlocked candidate with
 * note" design): a bar across the card's bottom showing the status, which
 * opens a stepper New -> Contacted -> Interviewed -> Hired (a click on a step
 * sets it), "Move to <next>" and Reject. A rejected candidate keeps the stepper
 * dimmed and gets Undo, back to `statusBeforeReject` (New if it isn't known).
 * `onChange(status)` sets the status; Hired goes through the hire form there.
 */
const HireTracking = ({ id, status, statusBeforeReject, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const rejected = status === 'rejected';
  const index = rejected ? -1 : Math.max(0, STAGES.findIndex((stage) => stage.value === status));
  const hired = index === STAGES.length - 1;
  const current = rejected ? { value: 'rejected', label: 'Rejected' } : STAGES[index];
  const next = rejected || hired ? null : STAGES[index + 1];
  const panelId = `hire-stages-${id}`;

  let info = `Step ${index + 1} of ${STAGES.length}`;
  if (rejected) info = 'Marked as rejected';
  else if (hired) info = 'Marked as hired';

  return (
    <div className={styles.hireTracking}>
      <button
        type="button"
        className={styles.htToggle}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <Icon name="Route" size={17} className={styles.htIcon} />
        <span className={styles.htLabel}>Hire tracking</span>
        <span className={`${styles.htChip} ${styles[TONE[current.value]]}`}>
          <span aria-hidden="true" className={styles.htChipDot} />
          {current.label}
        </span>
        <Icon name="ChevronDown" size={16} strokeWidth={2.2} className={`${styles.htChevron} ${isOpen ? styles.up : ''}`} />
      </button>

      <div className={`${styles.expandWrap} ${isOpen ? styles.open : ''}`}>
        <div className={styles.expandInner}>
          <div id={panelId} className={styles.htPanel}>
            <div className={`${styles.stepper} ${rejected ? styles.stepperOff : ''}`}>
              <span aria-hidden="true" className={styles.stepTrack} />
              <span
                aria-hidden="true"
                className={`${styles.stepFill} ${styles[TONE[current.value]]}`}
                style={{ width: `${Math.max(0, index) * 25}%` }}
              />
              <div role="group" aria-label="Hire stage" className={styles.steps}>
                {STAGES.map((stage, i) => {
                  let state = 'future';
                  if (!rejected && i < index) state = 'done';
                  else if (!rejected && i === index) state = 'current';
                  return (
                    <button
                      key={stage.value}
                      type="button"
                      className={`${styles.step} ${styles[state]} ${styles[TONE[stage.value]]}`}
                      onClick={() => state !== 'current' && onChange(stage.value)}
                      aria-current={state === 'current' ? 'step' : undefined}
                    >
                      <span aria-hidden="true" className={styles.stepDot}>
                        {state === 'done' && <Icon name="Check" size={13} strokeWidth={3.2} />}
                        {state === 'current' && <span className={styles.stepDotInner} />}
                        {state === 'future' && i + 1}
                      </span>
                      <span className={styles.stepLabel}>{stage.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.htFoot}>
              <span className={`${styles.htInfo} ${rejected ? styles.isRejected : ''} ${hired ? styles.isHired : ''}`}>
                {rejected && <Icon name="X" size={14} strokeWidth={2.4} />}
                {hired && <Icon name="Check" size={14} strokeWidth={2.4} />}
                {info}
              </span>
              <div className={styles.htBtns}>
                {rejected && (
                  <button type="button" className={styles.htUndo} onClick={() => onChange(statusBeforeReject || 'new')}>
                    <Icon name="Undo2" size={13} strokeWidth={2.4} />
                    Undo
                  </button>
                )}
                {next && (
                  <>
                    <button type="button" className={styles.htReject} onClick={() => onChange('rejected')}>
                      <Icon name="X" size={12} strokeWidth={2.6} />
                      Reject
                    </button>
                    <button type="button" className={styles.htNext} onClick={() => onChange(next.value)}>
                      Move to {next.label}
                      <Icon name="ArrowRight" size={13} strokeWidth={2.4} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HireTracking;
