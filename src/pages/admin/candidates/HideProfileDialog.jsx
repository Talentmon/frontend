import { hideCandidate, num } from '../adminApi';
import ReasonDialog from '../components/ReasonDialog';

/** Hides a profile that isn't genuine from every company. The candidate is told at once, with the reason written here. */
const HideProfileDialog = ({ candidate, onClose, onDone }) => {
  const unlocks = candidate.unlockCount;
  return (
    <ReasonDialog
      icon="EyeOff"
      title={`Hide ${candidate.name || 'this candidate'} from companies?`}
      text={[
        'For a profile that isn’t genuine. It leaves Search and every company’s Bookmarked, with their notes on it: showing it again later doesn’t bring those back.',
        `${unlocks === 0 ? '' : unlocks === 1 ? 'The company that unlocked it keeps the CV. ' : `The ${num(unlocks)} companies that unlocked it keep the CV. `}The account keeps working.`,
      ]}
      readBy="the candidate reads it in the bell and on My CV"
      placeholder="The jobs on this CV couldn’t be confirmed."
      confirmLabel="Hide the profile"
      busyLabel="Hiding…"
      failed="Could not hide the profile. Please try again."
      action={(reason) => hideCandidate(candidate.id, reason)}
      onDone={onDone}
      onClose={onClose}
    />
  );
};

export default HideProfileDialog;
