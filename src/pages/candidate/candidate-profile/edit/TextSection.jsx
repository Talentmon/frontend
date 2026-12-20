import SectionShell from './SectionShell';
import RichTextEditor from './RichTextEditor';
import { I } from './icons';

const SUMMARY_MIN_LENGTH = 200;

/**
 * The summary: always right under the work preferences (it doesn't move), with the section
 * menu's Hide and Delete. Under the text: whether it's long enough, and its length.
 */
const TextSection = ({ sec, open, renaming, menu, onToggleOpen, onStartRename, onRenameCommit, onChangeText, overlay = false }) => {
  const plain = (sec.text || '').replace(/<[^>]*>/g, '').trim();
  const isSummary = sec.type === 'summary';
  const tooShort = isSummary && plain.length < SUMMARY_MIN_LENGTH;
  const meta = isSummary ? 'Shown at the top of your CV' : plain ? `${plain.length} characters` : 'Empty';

  return (
    <SectionShell
      sectionKey={sec.id}
      icon={sec.icon}
      title={sec.title}
      meta={meta}
      renamable
      movable={!isSummary}
      hidden={!!sec.hidden}
      menu={
        menu && {
          ...menu,
          deleteText: isSummary
            ? 'This removes your summary from your profile. You can add it again later.'
            : 'This removes the section. You can add it again later.',
        }
      }
      open={open}
      renaming={renaming}
      onToggleOpen={onToggleOpen}
      onStartRename={onStartRename}
      onRename={onRenameCommit}
      overlay={overlay}
    >
      <RichTextEditor html={sec.text || ''} placeholder="A few sentences…" onChange={onChangeText} />
      {isSummary && (
        <div className="text-foot">
          {tooShort ? (
            <span className="tf-state short">
              <I name="info" strokeWidth={2} />
              At least {SUMMARY_MIN_LENGTH} characters
            </span>
          ) : (
            <span className="tf-state ok">
              <I name="checkCircle" strokeWidth={2} />
              Long enough for a strong CV
            </span>
          )}
          <span className="tf-count">
            {plain.length} / {SUMMARY_MIN_LENGTH} min
          </span>
        </div>
      )}
    </SectionShell>
  );
};

export default TextSection;
