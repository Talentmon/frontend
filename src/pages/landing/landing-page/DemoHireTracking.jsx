import React, { useState } from 'react';
import Icon from 'components/AppIcon';

const STAGES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interviewed', label: 'Interviewed' },
  { value: 'hired', label: 'Hired' }
];

/**
 * The demo card's Hire tracking: the Purchased card's (purchased-profiles/
 * components/HireTracking.jsx) in the landing's dark palette, kept in its own
 * state. A bar with the stage chip that opens the steps New -> Contacted ->
 * Interviewed -> Hired (a click sets one), "Step N of 4", Reject and
 * "Move to <next>"; a rejected candidate gets a faded stepper and Undo, back to
 * the step they were at.
 */
const DemoHireTracking = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState('new');
  const [beforeReject, setBeforeReject] = useState('new');

  const rejected = status === 'rejected';
  const index = rejected ? -1 : STAGES.findIndex((stage) => stage.value === status);
  const hired = index === STAGES.length - 1;
  const current = rejected ? { value: 'rejected', label: 'Rejected' } : STAGES[index];
  const next = rejected || hired ? null : STAGES[index + 1];

  const reject = () => {
    setBeforeReject(status);
    setStatus('rejected');
  };

  let info = `Step ${index + 1} of ${STAGES.length}`;
  if (rejected) info = 'Marked as rejected';
  else if (hired) info = 'Marked as hired';

  return (
    <div className="tc-track">
      <button
        type="button"
        className="tc-track-toggle"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-controls="lpHireStages"
      >
        <Icon name="Route" size={17} className="tc-track-icon" />
        <span className="tc-track-label">Hire tracking</span>
        <span className={`tc-chip t-${current.value}`}>
          <span aria-hidden="true" className="tc-chip-dot" />
          {current.label}
        </span>
        <Icon name="ChevronDown" size={16} strokeWidth={2.2} className={`tc-track-chevron${isOpen ? ' up' : ''}`} />
      </button>

      <div className={`tc-expand${isOpen ? ' open' : ''}`}>
        <div className="tc-expand-inner">
          <div id="lpHireStages" className="tc-ht-panel">
            <div className={`tc-stepper${rejected ? ' off' : ''}`}>
              <span aria-hidden="true" className="tc-step-track" />
              <span
                aria-hidden="true"
                className={`tc-step-fill t-${current.value}`}
                style={{ width: `${Math.max(0, index) * 25}%` }}
              />
              <div role="group" aria-label="Hire stage" className="tc-steps">
                {STAGES.map((stage, i) => {
                  let state = 'future';
                  if (!rejected && i < index) state = 'done';
                  else if (!rejected && i === index) state = 'current';
                  return (
                    <button
                      key={stage.value}
                      type="button"
                      className={`tc-step ${state} t-${stage.value}`}
                      onClick={() => state !== 'current' && setStatus(stage.value)}
                      aria-current={state === 'current' ? 'step' : undefined}
                    >
                      <span aria-hidden="true" className="tc-step-dot">
                        {state === 'done' && <Icon name="Check" size={13} strokeWidth={3.2} />}
                        {state === 'current' && <span className="tc-step-dot-in" />}
                        {state === 'future' && i + 1}
                      </span>
                      <span className="tc-step-label">{stage.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="tc-ht-foot">
              <span className={`tc-ht-info${rejected ? ' is-rejected' : ''}${hired ? ' is-hired' : ''}`}>
                {rejected && <Icon name="X" size={14} strokeWidth={2.4} />}
                {hired && <Icon name="Check" size={14} strokeWidth={2.4} />}
                {info}
              </span>
              <div className="tc-ht-btns">
                {rejected && (
                  <button type="button" className="tc-ht-undo" onClick={() => setStatus(beforeReject)}>
                    <Icon name="Undo2" size={13} strokeWidth={2.4} />
                    Undo
                  </button>
                )}
                {next && (
                  <>
                    <button type="button" className="tc-ht-reject" onClick={reject}>
                      <Icon name="X" size={12} strokeWidth={2.6} />
                      Reject
                    </button>
                    <button type="button" className="tc-ht-next" onClick={() => setStatus(next.value)}>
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

export default DemoHireTracking;
