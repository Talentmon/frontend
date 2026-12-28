import { useState } from 'react';
import Unfold from 'components/ui/Unfold';
import { dateTime, eur, getRevenue } from '../adminApi';
import AdminLoadError from '../components/AdminLoadError';
import AdminTable from '../components/AdminTable';
import CompanyLink from '../components/CompanyLink';
import { Badge, CardHead, MoreFoot } from '../components/PageParts';
import usePagedList from '../usePagedList';

const dash = <span className="muted">—</span>;

// The ids are the names the backend sorts by.
const COLUMNS = [
  { id: 'company', label: 'Company', width: '20%', sortBy: true, cell: (s) => <CompanyLink company={s.company}>{s.company.deletedAt && <span className="sub">deleted</span>}</CompanyLink> },
  { id: 'when', label: 'When', desc: true, sortBy: true, cell: (s) => <span className="nowrap">{dateTime(s.at)}</span> },
  { id: 'by', label: 'Bought by', width: '16%', sortBy: true, cell: (s) => s.by || <span className="muted" title="Not on record any more">—</span> },
  { id: 'place', label: 'City, country', sortBy: true, cell: (s) => [s.city, s.country].filter(Boolean).join(', ') || dash },
  { id: 'package', label: 'Package', sortBy: true, cell: (s) => s.package || dash },
  { id: 'credits', label: 'Credits', right: true, desc: true, sortBy: true, cell: (s) => s.credits },
  {
    id: 'paid',
    label: 'Paid',
    right: true,
    desc: true,
    sortBy: true,
    cell: (s) => (s.refunded ? <Badge tone="red" title={`${eur(s.refundedCents)} given back`}>Refunded</Badge> : <><b>{eur(s.paidCents)}</b>{s.refundedCents > 0 && <span className="sub">{eur(s.refundedCents)} refunded</span>}</>),
  },
  { id: 'left', label: 'Left to you', right: true, desc: true, sortBy: true, cell: (s) => (s.netCents === null ? <span className="muted" title="Paddle’s fee isn’t recorded for it">not known</span> : eur(s.netCents)) },
];

/** Every credit purchase of the period, a page at a time. */
const RevenueCard = ({ period, periodLabel }) => {
  const [sort, setSort] = useState(null);
  const { list, stale, failed, loadingMore, more, retry } = usePagedList((page) => getRevenue({ period, sort, page }), [period, sort?.id, sort?.dir].join('|'));
  return (
    <section className="card">
      <CardHead icon="ShoppingCart" title="Credit purchases" tag={periodLabel} sub="Who bought, when and from where, and what was left of it" />
      {failed && <div className="card-body"><AdminLoadError text="The purchases couldn’t be loaded." onRetry={retry} /></div>}
      {list && (
        <div className={`fading${stale ? ' refetching' : ''}`}>
          <Unfold when={list.page}>
            <AdminTable label="Credit purchases" columns={COLUMNS} rows={list.items} sort={sort} onSort={setSort} presorted size="wide" empty="No purchases in this period." emptyIcon="ShoppingCart" />
          </Unfold>
        </div>
      )}
      <MoreFoot shown={list?.items.length} total={list?.total} loading={loadingMore} onMore={more} />
    </section>
  );
};

export default RevenueCard;
