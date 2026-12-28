import { count, suspendCompany } from '../adminApi';
import ReasonDialog from '../components/ReasonDialog';

/** Closes a company's account until an admin lets it back in. The company is told at once, with the reason written here. */
const SuspendCompanyDialog = ({ data: { company, credits, unlocks, team }, onClose, onDone }) => {
  const people = team.filter((m) => m.status === 'ACTIVE').length;
  const loses = [
    unlocks > 0 && `the ${count(unlocks, 'CV')} it unlocked`,
    'Search',
    'buying credits',
  ].filter(Boolean);
  return (
    <ReasonDialog
      icon="Ban"
      title={`Suspend ${company.name}?`}
      text={[
        `For a company that breaks the Terms. ${people > 1 ? `Its ${people} people lose` : 'It loses'} ${loses.slice(0, -1).join(', ')} and ${loses[loses.length - 1]}, and candidates don’t see the company any more. It can still write to support and delete its account.`,
        `Nothing is deleted${credits.balance > 0 ? `, and its ${count(credits.balance, 'credit')} ${credits.balance === 1 ? 'stays' : 'stay'}` : ''}. You can let it back in at any time.`,
      ]}
      readBy="the company reads it instead of its pages, and in the bell"
      placeholder="Candidates report that you sell their contact details to other companies."
      confirmLabel="Suspend the company"
      busyLabel="Suspending…"
      failed="Could not suspend the company. Please try again."
      action={(reason) => suspendCompany(company.id, reason)}
      onDone={onDone}
      onClose={onClose}
    />
  );
};

export default SuspendCompanyDialog;
