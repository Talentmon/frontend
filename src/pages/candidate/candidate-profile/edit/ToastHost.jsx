import { closing } from 'components/ui/closing';
import { nounPlural } from './data';

/**
 * The editor's toasts at the bottom, all in the look of the 2026-12-23 CandUndoToast2 design
 * (index.jsx's TOASTS and UNDO sections): a dark card, an icon on the left, buttons and × on the right.
 *
 * `toasts`: what went wrong (every pushToast is a problem: a required field, the CV not loaded or
 * not saved, the photo), { id, msg, actionLabel? }: a red warning, the message, the action as an
 * outlined button ("Try again"). `onAction(id)` / `onDismiss(id)`.
 * `undo`, under them: { items, ms, onUndo, onUndoAll, onDismiss }. `items`, newest last, are
 * { id, name, noun, sub }: one says "Docker removed" over "From Skills · undo within 10 seconds";
 * more say "2 skills removed" ("3 items removed" when they differ) over their names, newest first,
 * with Undo (the newest) and Undo all. The gold ring round the trash runs out with the time (`ms`)
 * and starts again with each delete or Undo.
 * `restored`: { id, name, nouns, onDismiss }: after Undo brought back the last one, or Undo all
 * every one: "Docker restored" / "2 skills restored" beside a green check.
 * `onPause` / `onResume`: while the pointer is on a toast, none of them goes (and the ring waits).
 */

/** "2 skills", or "3 items" when they're not all the same kind of thing. */
const countOf = (nouns) => {
  const same = nouns.every((x) => x === nouns[0]);
  return `${nouns.length} ${nounPlural(same ? nouns[0] : 'item', nouns.length)}`;
};

const Svg = ({ size = 16, width = 2, children }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const TrashIcon = () => (
  <Svg>
    <path d="M4 7h16" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
  </Svg>
);
const UndoIcon = () => (
  <Svg width={2.3}>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Svg>
);
const CheckIcon = () => (
  <Svg size={17}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
const AlertIcon = () => (
  <Svg size={18}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.2" />
    <path d="M12 16.4h.01" />
  </Svg>
);
const DismissButton = ({ onClick }) => (
  <button type="button" className="t-x" aria-label="Dismiss" title="Dismiss" onClick={onClick}>
    <Svg size={15} width={2.2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  </button>
);

const ErrorToast = ({ toast, onAction, onDismiss, onPause, onResume }) => (
  <div ref={closing} className="toast is-error" role="alert" onMouseEnter={onPause} onMouseLeave={onResume}>
    <span className="t-tile is-err">
      <AlertIcon />
    </span>
    <span className="t-msg">{toast.msg}</span>
    {toast.actionLabel && (
      <button type="button" className="t-btn" onClick={() => onAction(toast.id)}>
        {toast.actionLabel}
      </button>
    )}
    <DismissButton onClick={() => onDismiss(toast.id)} />
  </div>
);

const UndoToast = ({ undo, onPause, onResume }) => {
  const { items, ms } = undo;
  const newest = items[items.length - 1];
  const several = items.length > 1;
  return (
    <div ref={closing} className={`toast is-undo${several ? ' is-several' : ''}`} role="status" onMouseEnter={onPause} onMouseLeave={onResume}>
      <span className="t-ring">
        <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
          <circle className="t-ring-bg" cx="20" cy="20" r="17" />
          {/* Drawn again (key) each time the time starts over, so it runs out from full. */}
          <circle key={newest.id} className="t-ring-fg" cx="20" cy="20" r="17" style={{ animationDuration: `${ms}ms` }} />
        </svg>
        <TrashIcon />
      </span>
      <span className="t-text">
        {several ? (
          <span className="t-title">{countOf(items.map((it) => it.noun))} removed</span>
        ) : (
          <span className="t-title">
            <span className="t-name">{newest.name}</span> <span className="t-verb">removed</span>
          </span>
        )}
        <span className="t-sub">
          {several
            ? items
                .map((it) => it.name)
                .reverse()
                .join(', ')
            : `${newest.sub} · undo within ${Math.round(ms / 1000)} seconds`}
        </span>
      </span>
      <span className="t-btns">
        <button type="button" className="t-btn has-icon" onClick={undo.onUndo} title={several ? `Bring back ${newest.name}` : undefined}>
          <UndoIcon />
          Undo
        </button>
        {several && (
          <button type="button" className="t-btn is-solid" onClick={undo.onUndoAll}>
            Undo all
          </button>
        )}
      </span>
      <DismissButton onClick={undo.onDismiss} />
    </div>
  );
};

const RestoredToast = ({ restored, onPause, onResume }) => (
  <div ref={closing} className="toast is-restored" role="status" onMouseEnter={onPause} onMouseLeave={onResume}>
    <span className="t-tile is-ok">
      <CheckIcon />
    </span>
    {restored.nouns.length > 1 ? (
      <span className="t-title">{countOf(restored.nouns)} restored</span>
    ) : (
      <span className="t-title">
        <span className="t-name">{restored.name}</span> <span className="t-verb">restored</span>
      </span>
    )}
    <DismissButton onClick={restored.onDismiss} />
  </div>
);

const ToastHost = ({ toasts, undo, restored, onAction, onDismiss, onPause, onResume }) => (
  <div className="toast-host">
    {toasts.map((t) => (
      <ErrorToast key={t.id} toast={t} onAction={onAction} onDismiss={onDismiss} onPause={onPause} onResume={onResume} />
    ))}
    {undo ? (
      <UndoToast key="undo" undo={undo} onPause={onPause} onResume={onResume} />
    ) : (
      restored && <RestoredToast key={`restored-${restored.id}`} restored={restored} onPause={onPause} onResume={onResume} />
    )}
  </div>
);

export default ToastHost;
