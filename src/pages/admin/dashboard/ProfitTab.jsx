import { useState } from 'react';
import Icon from 'components/AppIcon';
import saveFile from 'utils/saveFile';
import { barWidth, count, eur, getProfitFile, monthTitle, num, share } from '../adminApi';
import AdminTable from '../components/AdminTable';
import { useAdminToast } from '../components/AdminToast';
import { CardHead, Strip } from '../components/PageParts';
import ExpensesCard from './ExpensesCard';
import { CATEGORY } from './expenseWords';
import RevenueCard from './RevenueCard';

const off = (cents) => (cents > 0 ? eur(-cents) : eur(cents));

/** From what companies paid to what is left at the end. */
const sums = (profit) => {
  if (!profit) return ['Companies paid', 'VAT and Paddle’s fee', 'Left to you', 'Expenses', 'Profit'].map((label, i) => ({ ...LOOK[i], label, value: '—' }));
  const { purchaseCount, paidCents, vatCents, feeCents, netCents, unknownCount, unknownCents, expensesCents, fixedCents, variableCents, profitCents } = profit;
  return [
    { label: 'Companies paid', value: eur(paidCents), hint: count(purchaseCount, 'purchase') },
    { label: 'VAT and Paddle’s fee', value: off(vatCents + feeCents), hint: `${eur(vatCents)} VAT, ${eur(feeCents)} fee` },
    { label: 'Left to you', value: eur(netCents), hint: unknownCount > 0 ? `without ${count(unknownCount, 'purchase')} (${eur(unknownCents)}), fee not known` : 'of the purchases' },
    { label: 'Expenses', value: off(expensesCents), hint: `${eur(fixedCents)} fixed, ${eur(variableCents)} variable` },
    { label: profitCents < 0 ? 'Loss' : 'Profit', value: eur(profitCents), valueTone: profitCents < 0 ? 'red' : profitCents > 0 ? 'green' : undefined, hint: 'before profit tax' },
  ].map((cell, i) => ({ ...LOOK[i], ...cell }));
};
const LOOK = [
  { icon: 'Wallet' },
  { icon: 'Percent', tone: 'grey' },
  { icon: 'Coins', tone: 'blue' },
  { icon: 'Receipt', tone: 'violet' },
  { icon: 'TrendingUp', tone: 'green', main: true },
];

const MONTH_COLUMNS = [
  { id: 'month', label: 'Month', cell: (m) => <b className="nowrap">{monthTitle(m.month)}</b> },
  { id: 'purchases', label: 'Purchases', right: true, cell: (m) => m.purchaseCount },
  { id: 'paid', label: 'Paid', right: true, cell: (m) => eur(m.paidCents) },
  { id: 'left', label: 'Left to you', right: true, cell: (m) => <span title={m.unknownCents > 0 ? `${eur(m.unknownCents)} more was paid, its fee not known` : undefined}>{eur(m.netCents)}</span> },
  { id: 'expenses', label: 'Expenses', right: true, cell: (m) => off(m.expensesCents) },
  { id: 'profit', label: 'Profit', right: true, cell: (m) => <b className={m.profitCents < 0 ? 'red' : undefined}>{eur(m.profitCents)}</b> },
];

/** The running month, and those behind it since the first with anything in it. */
const sinceTheFirst = (months = []) => {
  const oldest = months.reduce((last, m, i) => (m.purchaseCount || m.paidCents || m.netCents || m.expensesCents ? i : last), 0);
  return months.slice(0, oldest + 1);
};

const CategoryBar = ({ category, cents, total, max }) => (
  <div className="tile">
    <div className="bar-head">
      <span><Icon name={CATEGORY[category].icon} size={16} aria-hidden="true" /><b>{CATEGORY[category].label}</b></span>
      <span className="nowrap"><span className="muted">{share(cents, total)}% ·</span> <b>{eur(cents)}</b></span>
    </div>
    <div className="track"><i style={{ width: barWidth(cents, max) }} /></div>
  </div>
);

/** What came in, what Talentmon paid for, and the profit. `onChanged`: an expense was added, changed or deleted. */
const ProfitTab = ({ profit, period, periodLabel, onChanged }) => {
  const [downloading, setDownloading] = useState(false);
  const toast = useAdminToast();
  const categories = profit?.byCategory || [];

  const download = async () => {
    setDownloading(true);
    try {
      saveFile(await getProfitFile(period), `talentmon-profit-${period}-${new Date().toLocaleDateString('en-CA')}.xlsx`);
    } catch {
      toast.failed('Could not make the file. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <section className="card">
        <CardHead icon="Wallet" title="What is left" tag={periodLabel} sub="What companies paid, less VAT, Paddle’s fee and your own expenses">
          <button type="button" className="btn" disabled={downloading} onClick={download}><Icon name="Download" size={17} />{downloading ? 'Preparing…' : 'Download for Excel'}</button>
        </CardHead>
        <Strip inset cells={sums(profit)} />
      </section>

      <RevenueCard period={period} periodLabel={periodLabel} />
      <ExpensesCard profit={profit} periodLabel={periodLabel} onChanged={onChanged} />

      <div className="cols wide">
        <section className="card">
          <CardHead icon="Calendar" title="Month by month" tag="Last 12 months" sub="Whatever the period above" />
          <AdminTable label="Month by month" columns={MONTH_COLUMNS} rows={sinceTheFirst(profit?.months)} rowKey={(m) => m.month} size="narrow" empty="—" emptyIcon="Calendar" />
        </section>
        <section className="card">
          <CardHead icon="ChartColumn" title="Expenses by category" tag={periodLabel} />
          <div className="card-body stack-s">
            {categories.map((c) => <CategoryBar key={c.category} {...c} total={profit.expensesCents} max={categories[0].cents} />)}
            {!categories.length && <p className="muted">{profit ? 'No expenses in this period.' : num()}</p>}
          </div>
        </section>
      </div>
    </>
  );
};

export default ProfitTab;
