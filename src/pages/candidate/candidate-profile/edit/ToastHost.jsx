import { nounPlural } from './data';

/**
 * The editor's toasts at the bottom: messages (`toasts`), and under them the one Undo toast for
 * everything deleted, per the 2026-12-23 CandUndoToast2 design (index.jsx's UNDO section).
 *
 * `undo`: { items, ms, onUndo, onUndoAll, onDismiss }. `items`, newest last, are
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

const TrashIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
  </svg>
);
const UndoIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
const CheckIcon = () => (
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const DismissButton = ({ onClick }) => (
  <button type="button" className="tu-x" aria-label="Dismiss" title="Dismiss" onClick={onClick}>
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  </button>
);

const UndoToast = ({ undo, onPause, onResume }) => {
  const { items, ms } = undo;
  const newest = items[items.length - 1];
  const several = items.length > 1;
  return (
    <div className={`toast-undo${several ? ' is-several' : ''}`} role="status" onMouseEnter={onPause} onMouseLeave={onResume}>
      <span className="tu-ring">
        <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
          <circle className="tu-ring-bg" cx="20" cy="20" r="17" />
          {/* Drawn again (key) each time the time starts over, so it runs out from full. */}
          <circle key={newest.id} className="tu-ring-fg" cx="20" cy="20" r="17" style={{ animationDuration: `${ms}ms` }} />
        </svg>
        <TrashIcon />
      </span>
      <span className="tu-text">
        {several ? (
          <span className="tu-title">{countOf(items.map((it) => it.noun))} removed</span>
        ) : (
          <span className="tu-title">
            <span className="tu-name">{newest.name}</span> <span className="tu-verb">removed</span>
          </span>
        )}
        <span className="tu-sub">
          {several
            ? items
                .map((it) => it.name)
                .reverse()
                .join(', ')
            : `${newest.sub} · undo within ${Math.round(ms / 1000)} seconds`}
        </span>
      </span>
      <span className="tu-btns">
        <button type="button" className="tu-undo" onClick={undo.onUndo} title={several ? `Bring back ${newest.name}` : undefined}>
          <UndoIcon />
          Undo
        </button>
        {several && (
          <button type="button" className="tu-undo-all" onClick={undo.onUndoAll}>
            Undo all
          </button>
        )}
      </span>
      <DismissButton onClick={undo.onDismiss} />
    </div>
  );
};

const RestoredToast = ({ restored, onPause, onResume }) => (
  <div className="toast-undo is-restored" role="status" onMouseEnter={onPause} onMouseLeave={onResume}>
    <span className="tu-check">
      <CheckIcon />
    </span>
    {restored.nouns.length > 1 ? (
      <span className="tu-title">{countOf(restored.nouns)} restored</span>
    ) : (
      <span className="tu-title">
        <span className="tu-name">{restored.name}</span> <span className="tu-verb">restored</span>
      </span>
    )}
    <DismissButton onClick={restored.onDismiss} />
  </div>
);

const ToastHost = ({ toasts, undo, restored, onAction, onPause, onResume }) => (
  <div className="toast-host">
    {toasts.map((t) => (
      <div className={`toast${t.in ? ' in' : ''}`} key={t.id} onMouseEnter={onPause} onMouseLeave={onResume}>
        <span>{t.msg}</span>
        {t.actionLabel && (
          <button
            type="button"
            onClick={() => {
              onAction(t.id);
            }}
          >
            {t.actionLabel}
          </button>
        )}
      </div>
    ))}
    {undo ? (
      <UndoToast key="undo" undo={undo} onPause={onPause} onResume={onResume} />
    ) : (
      restored && <RestoredToast key={`restored-${restored.id}`} restored={restored} onPause={onPause} onResume={onResume} />
    )}
  </div>
);

export default ToastHost;
