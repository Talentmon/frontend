import Icon from 'components/AppIcon';
import { COMPANY_STATUS, eur, runwayLabel } from '../adminApi';
import CompanyLink from './CompanyLink';
import { Badge } from './PageParts';
import { formatNumber } from 'utils/numbers';

const STATUSES = Object.keys(COMPANY_STATUS);

export const Rating = ({ value, reviews }) => (
  <span className="rated"><Icon name="Star" size={14} fill="currentColor" aria-hidden="true" /><b>{value.toFixed(1)}</b><span className="muted">· {formatNumber(reviews)}</span></span>
);

/**
 * A company as a customer: what it has, spends and paid. In the dashboard's list and on the Companies page. Rows as
 * the backend's getCompanies gives them, and the ids are the names it sorts by.
 */
export const MONEY_COLUMNS = [
  { id: 'name', label: 'Company', width: '22%', sortBy: (c) => c.name, cell: (c) => <CompanyLink company={c} /> },
  { id: 'seats', label: 'Seats', right: true, desc: true, sortBy: (c) => c.seats, cell: (c) => c.seats },
  { id: 'balance', label: 'Balance', right: true, desc: true, sortBy: (c) => c.balance, cell: (c) => <b>{formatNumber(c.balance)}</b> },
  { id: 'spent', label: 'Spent', right: true, desc: true, sortBy: (c) => c.spentCredits, cell: (c) => formatNumber(c.spentCredits) },
  { id: 'bought', label: 'Bought', right: true, desc: true, sortBy: (c) => c.boughtCredits, cell: (c) => formatNumber(c.boughtCredits) },
  { id: 'burn', label: 'Spent, 30 days', right: true, desc: true, sortBy: (c) => c.burnPerMonth, cell: (c) => formatNumber(c.burnPerMonth) },
  { id: 'runway', label: 'Runway', right: true, desc: true, sortBy: (c) => c.runwayMonths, cell: (c) => runwayLabel(c.runwayMonths) },
  { id: 'rating', label: 'Rating', right: true, desc: true, sortBy: (c) => c.rating, cell: (c) => (c.rating ? <Rating value={c.rating} reviews={c.reviewCount} /> : '—') },
  { id: 'revenue', label: 'Paid', right: true, desc: true, sortBy: (c) => c.ltvCents, cell: (c) => <b>{eur(c.ltvCents)}</b> },
  {
    id: 'status',
    label: 'Status',
    sortBy: (c) => STATUSES.indexOf(c.status),
    cell: ({ status }) => <Badge dot tone={COMPANY_STATUS[status].tone} title={COMPANY_STATUS[status].title}>{COMPANY_STATUS[status].label}</Badge>,
  },
];
