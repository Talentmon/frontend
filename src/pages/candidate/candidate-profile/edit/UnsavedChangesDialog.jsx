import { useRef } from 'react';
import { closing } from 'components/ui/closing';
import useDialogFocus from 'hooks/useDialogFocus';
import { I, SecIcon } from './icons';

// Rows named; past that, the first ones and "and N more".
const LIST_MAX = 5;

/** "You edited 3 sections." — with the order too, or only the order. */
const leadOf = (changes) => {
  if (!changes.length) return 'Your changes aren’t on your CV yet.';
  const order = changes.some((c) => c.key === 'order');
  const n = changes.length - (order ? 1 : 0);
  if (!n) return 'You changed the section order. It’s not on your CV yet.';
  const sections = `${n} ${n === 1 ? 'section' : 'sections'}`;
  return `You edited ${sections}${order ? ' and the section order' : ''}. They’re not on your CV yet.`;
};

/**
 * Back to profile with unsaved changes (2026-12-21 CandUnsavedChanges2 design; the editor's Inter,
 * not the design's Onest): how many parts changed, each with what in it (describeChanges), and
 * Keep editing / Discard / Save changes. Save changes has the focus; Escape or a click outside keeps
 * editing. While it saves, the buttons wait and it stays open.
 */
const UnsavedChangesDialog = ({ changes, saving, onKeep, onDiscard, onSave }) => {
  const ref = useRef(null);
  useDialogFocus(ref, { onClose: onKeep, disabled: saving, initialFocus: '[data-dialog-save]' });

  const listed = changes.length > LIST_MAX ? changes.slice(0, LIST_MAX - 1) : changes;
  const more = changes.length - listed.length;

  return (
    <div ref={closing} className="uc-overlay" onClick={(e) => e.target === e.currentTarget && !saving && onKeep()}>
      <div
        ref={ref}
        className="uc-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ucTitle"
        aria-describedby="ucText"
      >
        <div className="uc-top">
          <div className="uc-head">
            <span className="uc-ic" aria-hidden="true">
              <I name="pencilAlt" strokeWidth={2} />
              {changes.length > 0 && <span className="uc-count">{changes.length}</span>}
            </span>
            <h2 id="ucTitle">Save your changes?</h2>
          </div>
          <p id="ucText" className="uc-lead">
            {leadOf(changes)}
          </p>
        </div>

        {listed.length > 0 && (
          <ul className="uc-list">
            {listed.map((c) => (
              <li key={c.key}>
                <span className="uc-li-ic" aria-hidden="true">
                  {c.iconName ? <I name={c.iconName} strokeWidth={1.9} /> : <SecIcon kind={c.icon} strokeWidth={1.9} />}
                </span>
                <span className="uc-li-text">
                  <span className="uc-li-name">{c.title}</span>
                  {c.sub && (
                    <span className="uc-li-sub" title={c.sub}>
                      {c.sub}
                    </span>
                  )}
                </span>
                <span className="uc-li-what">{c.detail}</span>
              </li>
            ))}
            {more > 0 && <li className="uc-more">and {more} more</li>}
          </ul>
        )}

        <div className="uc-btns">
          <button type="button" className="uc-keep" onClick={onKeep} disabled={saving}>
            Keep editing
          </button>
          <button type="button" className="uc-discard" onClick={onDiscard} disabled={saving}>
            Discard
          </button>
          <button type="button" className="uc-save" onClick={onSave} disabled={saving} data-dialog-save>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UnsavedChangesDialog;
