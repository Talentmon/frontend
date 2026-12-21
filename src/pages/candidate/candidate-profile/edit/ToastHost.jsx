
/**
 * The editor's toasts at the bottom: messages (`toasts`), and under them the one Undo toast for
 * everything deleted (`undo`: { label, more, onUndo, onUndoAll }, index.jsx): the newest by name,
 * "+N more", Undo for the newest and, with more than one, Undo all.
 * `onPause` / `onResume`: while the pointer is on a toast, none of them goes.
 */
const ToastHost = ({ toasts, undo, onAction, onPause, onResume }) => (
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
    {undo && (
      <div className="toast in toast-undo" role="status" onMouseEnter={onPause} onMouseLeave={onResume}>
        <span className="tu-msg">
          <span className="tu-label">Deleted: {undo.label}</span>
          {undo.more > 0 && <span className="tu-more">+{undo.more} more</span>}
        </span>
        <span className="tu-btns">
          <button type="button" onClick={undo.onUndo}>
            Undo
          </button>
          {undo.more > 0 && (
            <button type="button" onClick={undo.onUndoAll}>
              Undo all ({undo.more + 1})
            </button>
          )}
        </span>
      </div>
    )}
  </div>
);

export default ToastHost;
