import Icon from 'components/AppIcon';
import { barWidth, eur, eurCents2, num, pct, share } from '../adminApi';
import { Badge, CardHead, Note, Stat, Strip } from '../components/PageParts';
import Steps from './Steps';

// "Revenue from the top 10" says nothing while ten companies or fewer have bought.
const TOP_BUYERS = 10;

const PackageBar = ({ pkg, max, popular }) => (
  <div className="tile">
    <div className="bar-head">
      <span>
        <b>{pkg.name}</b>
        {pkg.credits !== null && <span className="muted">· {num(pkg.credits)}</span>}
        {popular && <Badge tone="amber" title="Bought more often than any other"><Icon name="Star" size={14} fill="currentColor" aria-hidden="true" />Most popular</Badge>}
      </span>
      <span className="nowrap"><span className="muted">{num(pkg.units)} ·</span> <b>{eur(pkg.revenueCents)}</b></span>
    </div>
    <div className="track"><i style={{ width: barWidth(pkg.revenueCents, max) }} /></div>
  </div>
);

const PurchasesTab = ({ purchases, periodLabel, isAllTime }) => {
  const { funnel, behaviour, quality, salesByPackage: packages = [] } = purchases || {};
  const checkouts = behaviour?.checkouts;
  const revenue = packages.reduce((sum, p) => sum + p.revenueCents, 0);
  const most = Math.max(...packages.map((p) => p.revenueCents), 0);
  // Purchases whose package isn't on record are a row like the others, but no package to praise.
  const sold = packages.filter((p) => p.packageId && p.units > 0);
  const best = sold.reduce((top, p) => (p.revenueCents > (top?.revenueCents ?? 0) ? p : top), null);
  const mostSold = Math.max(...sold.map((p) => p.units), 0);
  // One that sells more than the others, not several that sell the same.
  const popular = sold.filter((p) => p.units === mostSold).length === 1 && sold.find((p) => p.units === mostSold);
  const manyBuyers = (quality?.buyers ?? 0) > TOP_BUYERS;
  const order = quality?.highestOrder;
  const unit = (value, text) => value !== null && value !== undefined && text;

  return (
    <>
      <section className="card">
        <CardHead
          icon="Funnel"
          title="Activation funnel"
          tag={periodLabel}
          sub={isAllTime ? 'Every company that ever signed up, deleted ones too' : 'Companies that signed up in this period, deleted ones too'}
        />
        <Steps
          steps={[
            { name: 'Signed up', tone: 'blue', value: num(funnel?.registered), text: '100%' },
            { name: 'Completed the profile', tone: 'violet', value: num(funnel?.completedProfile), text: funnel?.registered ? `${share(funnel.completedProfile, funnel.registered)}% of those that signed up` : 'of those that signed up' },
            { name: 'Bought a first pack', tone: 'amber', value: num(funnel?.boughtFirstPack), text: funnel?.completedProfile ? `${share(funnel.boughtFirstPack, funnel.completedProfile)}% of those with a profile` : 'of those with a profile' },
            { name: 'Bought again', tone: 'green', value: num(funnel?.boughtAgain), text: funnel?.boughtFirstPack ? `${share(funnel.boughtAgain, funnel.boughtFirstPack)}% of those that bought` : 'of those that bought' },
          ]}
        />
      </section>

      <div className="cols two even">
        <section className="card">
          <CardHead icon="ShoppingCart" title="Purchase behaviour" tag={periodLabel} sub="First and repeat purchases, and how they came about" />
          <div className="card-body stack-s">
            <Stat icon="Clock" label="Avg days to first purchase" value={num(behaviour?.avgDaysToFirstPurchase)} unit={unit(behaviour?.avgDaysToFirstPurchase, 'days')} />
            <Stat icon="RefreshCw" label="Avg days to repurchase" value={num(behaviour?.avgDaysToRepurchase)} unit={unit(behaviour?.avgDaysToRepurchase, 'days')} />
            <Stat icon="Coins" label="Median balance at repurchase" value={num(behaviour?.medianBalanceAtRepurchase)} unit={unit(behaviour?.medianBalanceAtRepurchase, behaviour?.medianBalanceAtRepurchase === 1 ? 'credit left' : 'credits left')} />
            <Stat icon="ArrowUp" label="Package upgrade rate" value={pct(behaviour?.packageUpgradeRatePercent)} unit={unit(behaviour?.packageUpgradeRatePercent, 'move up a tier')} />
            <Stat icon="ShoppingCart" label="Checkouts opened, not paid" value={checkouts ? `${checkouts.unpaid} of ${checkouts.paid + checkouts.unpaid}` : '—'} title="Paddle’s checkout was opened, and no payment came within an hour." />
          </div>
        </section>
        <section className="card">
          <CardHead icon="Package" title="Sales by package" tag={periodLabel} />
          <div className="card-body stack-s">
            {packages.map((pkg) => <PackageBar key={pkg.packageId || 'none'} pkg={pkg} max={most} popular={pkg === popular} />)}
            {best && <Note tone="green"><b>{best.name}</b> drives <b>{share(best.revenueCents, revenue)}% of revenue</b> — your best-value anchor.</Note>}
            {purchases && !packages.some((p) => p.units) && <p className="muted">No purchases in this period.</p>}
          </div>
        </section>
      </div>

      <section className="card">
        <CardHead icon="Wallet" title="Revenue quality" tag={periodLabel} sub="Price per credit, order size & risk" />
        <Strip
          inset
          cells={[
            { icon: 'Coins', label: 'Paid per credit, on average', value: quality?.effectiveCentsPerCredit != null ? eurCents2(quality.effectiveCentsPerCredit) : '—' },
            { icon: 'Award', tone: 'green', label: 'Highest single order', value: eur(order?.paidCents), hint: order && [order.package, order.company].filter(Boolean).join(' · ') },
            {
              icon: 'Users',
              tone: 'blue',
              label: `Revenue from top ${TOP_BUYERS}`,
              value: manyBuyers ? pct(quality.top10RevenueSharePercent) : '—',
              hint: manyBuyers ? `rides on ${TOP_BUYERS} accounts: watch their runway` : `(shown from ${TOP_BUYERS + 1} paying companies on)`,
            },
          ]}
        />
      </section>
    </>
  );
};

export default PurchasesTab;
