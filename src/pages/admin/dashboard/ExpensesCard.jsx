import { useState } from 'react';
import Icon from 'components/AppIcon';
import { count, deleteExpense, errorText, eur } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import AdminTable from '../components/AdminTable';
import { useAdminToast } from '../components/AdminToast';
import { Badge, CardHead, Check, IconTile } from '../components/PageParts';
import useCanEdit from '../useCanEdit';
import ExpenseDialog from './ExpenseDialog';
import { CATEGORY, dayLabel, KIND, REPEAT } from './expenseWords';
import { formatNumber } from 'utils/numbers';

const when = ({ repeat, startDate, endDate }) => {
  if (repeat === 'ONCE') return dayLabel(startDate);
  return endDate ? `${dayLabel(startDate)} – ${dayLabel(endDate)}` : `since ${dayLabel(startDate)}`;
};
const next = ({ repeat, nextOn }) => {
  if (nextOn) return repeat === 'ONCE' ? 'not paid yet' : `next on ${dayLabel(nextOn)}`;
  return repeat !== 'ONCE' && 'no longer paid';
};

const COLUMNS = [
  {
    id: 'name',
    label: 'Expense',
    width: '30%',
    sortBy: (e) => e.name,
    cell: (e) => (
      <div className="who-cell">
        <IconTile icon={CATEGORY[e.category].icon} tone="grey" size="s" iconSize={17} />
        <div><b className="expense-name">{e.name}</b><span className="sub">{e.note || CATEGORY[e.category].label}</span></div>
      </div>
    ),
  },
  { id: 'kind', label: 'Kind', sortBy: (e) => KIND[e.kind], cell: (e) => <Badge tone={e.kind === 'FIXED' ? 'blue' : 'amber'}>{KIND[e.kind]}</Badge> },
  { id: 'when', label: 'When', desc: true, sortBy: (e) => e.startDate, cell: (e) => <><span className="nowrap">{REPEAT[e.repeat]}, {when(e)}</span>{next(e) && <span className="sub">{next(e)}</span>}</> },
  {
    id: 'amount',
    label: 'Amount',
    right: true,
    desc: true,
    sortBy: (e) => e.amountEurCents,
    cell: (e) => <>{eur(e.amountEurCents)}{e.currency !== 'EUR' && <span className="sub">{formatNumber(e.amountCents / 100)} {e.currency}</span>}</>,
  },
];
const inPeriod = (label) => ({
  id: 'period',
  label,
  right: true,
  desc: true,
  sortBy: (e) => e.periodCents,
  cell: (e) => <><b>{eur(e.periodCents)}</b>{e.times > 1 && <span className="sub">{e.times} × {eur(e.amountEurCents)}</span>}</>,
});

/** What Talentmon pays, typed in by hand: those that were paid in the period, and the rest on a click. */
const ExpensesCard = ({ profit, periodLabel, onChanged }) => {
  const [dialog, confirm] = useAdminConfirm();
  const [editing, setEditing] = useState(null); // { expense }, without one for a new expense
  const [everything, setEverything] = useState(false);
  const [savedId, setSavedId] = useState(null); // stays in view though it isn't paid in this period
  const [deletingId, setDeletingId] = useState(null); // until its row is gone
  const canEdit = useCanEdit();
  const toast = useAdminToast();

  const expenses = profit?.expenses || [];
  const shown = everything ? expenses : expenses.filter((e) => e.times > 0 || e.id === savedId);
  const rest = expenses.filter((e) => !e.times).length;
  const deleting = expenses.some((e) => e.id === deletingId);

  const saved = (id) => {
    toast(editing.expense ? 'The expense is changed.' : 'The expense is added.');
    setSavedId(id);
    setEditing(null);
    onChanged();
  };
  const remove = async (expense) => {
    const sure = await confirm({
      icon: 'Trash2',
      danger: true,
      title: `Delete ${expense.name}?`,
      text: expense.repeat === 'ONCE'
        ? 'It is taken out of the month it was paid in, and the profit goes up by it.'
        : 'It is taken out of every month it was paid in. If you only stopped paying it, edit it and set its last day instead.',
      confirmLabel: 'Delete',
    });
    if (!sure) return;
    setDeletingId(expense.id);
    try {
      await deleteExpense(expense.id);
      toast(`${expense.name} is deleted.`);
      onChanged();
    } catch (err) {
      setDeletingId(null);
      toast.failed(errorText(err, 'Could not delete the expense. Please try again.'));
    }
  };

  const actions = {
    id: 'actions',
    label: '', // the buttons say what they do
    right: true,
    cell: (e) => (
      <span className="row-actions">
        <button type="button" className="btn compact quiet" aria-label={`Edit ${e.name}`} title="Edit" disabled={e.id === deletingId} onClick={() => setEditing({ expense: e })}><Icon name="Pencil" size={16} /></button>
        <button type="button" className="btn compact quiet danger" aria-label={`Delete ${e.name}`} title="Delete" disabled={deleting} onClick={() => remove(e)}>
          {e.id === deletingId ? <Icon name="Loader2" size={16} className="spinning" /> : <Icon name="Trash2" size={16} />}
        </button>
      </span>
    ),
  };

  return (
    <section className="card">
      <CardHead icon="Receipt" title="Expenses" tag={periodLabel} sub="What you pay, typed in by hand. One that repeats is typed in once.">
        <div className="head-actions">
          {rest > 0 && <Check checked={everything} onChange={setEverything}>{`Also ${rest} not paid in this period`}</Check>}
          {canEdit && <button type="button" className="btn primary" onClick={() => setEditing({})}><Icon name="Plus" size={17} />Add an expense</button>}
        </div>
      </CardHead>
      <AdminTable
        label="Expenses"
        columns={[...COLUMNS, inPeriod(periodLabel), ...(canEdit ? [actions] : [])]}
        rows={shown}
        empty={rest ? `Nothing was paid in this period. ${count(rest, 'expense is', 'expenses are')} outside it.` : 'No expenses yet: hosting, tools, ads, accounting… Without them the profit is all that is left of the purchases.'}
        emptyIcon="Receipt"
      />
      {editing && <ExpenseDialog expense={editing.expense} onClose={() => setEditing(null)} onDone={saved} />}
      {dialog}
    </section>
  );
};

export default ExpensesCard;
