import { count, deleteAccountOf } from '../adminApi';
import ReasonDialog from '../components/ReasonDialog';

/** Deletes a company's account the way its owner would, for good. Payments, reviews and its basic details stay (Privacy Policy §7). */
const DeleteCompanyDialog = ({ data: { company, credits, team }, onClose, onDone }) => {
  const people = team.filter((m) => m.status === 'ACTIVE').length;
  return (
    <ReasonDialog
      icon="Trash2"
      title={`Delete ${company.name}?`}
      text={[
        `When its owner asks you to, or for a company that isn’t real. ${people > 1 ? `The logins of its ${people} people` : 'Its login'}, the CVs it unlocked, its notes, bookmarks and support messages are gone for good${credits.balance > 0 ? `, and its ${count(credits.balance, 'credit')} with them` : ''}.`,
        'Its payments stay for the books, and so do its reviews and basic details, to know it if it signs up again. Talentmon doesn’t write to the owner about it: do that yourself.',
      ]}
      readBy="for your team only"
      placeholder="The owner asked for it by email."
      typed="DELETE"
      confirmLabel="Delete the account"
      busyLabel="Deleting…"
      failed="Could not delete the account. Please try again."
      action={(reason) => deleteAccountOf('company', company.id, reason)}
      onDone={onDone}
      onClose={onClose}
    />
  );
};

export default DeleteCompanyDialog;
