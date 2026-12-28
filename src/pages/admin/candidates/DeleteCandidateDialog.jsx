import { count, deleteAccountOf } from '../adminApi';
import ReasonDialog from '../components/ReasonDialog';

/** Deletes a candidate's account the way they would, for good. Companies that unlocked the CV keep their copy (Privacy Policy §7). */
const DeleteCandidateDialog = ({ data: { candidate, unlocks }, onClose, onDone }) => (
  <ReasonDialog
    icon="Trash2"
    title={`Delete ${candidate.name}’s account?`}
    text={[
      'When the candidate asks you to, or for a person who isn’t real. The CV, contact details, settings, support messages, sign-in history and login are gone for good.',
      `${unlocks.length ? `${count(unlocks.length, 'company', 'companies')} that unlocked the CV ${unlocks.length === 1 ? 'keeps its copy' : 'keep their copies'}, and any` : 'Any'} reviews they wrote stay, anonymous. Talentmon doesn’t write to the candidate about it: do that yourself.`,
    ]}
    readBy="for your team only"
    placeholder="The candidate asked for it by email."
    typed="DELETE"
    confirmLabel="Delete the account"
    busyLabel="Deleting…"
    failed="Could not delete the account. Please try again."
    action={(reason) => deleteAccountOf('candidate', candidate.id, reason)}
    onDone={onDone}
    onClose={onClose}
  />
);

export default DeleteCandidateDialog;
