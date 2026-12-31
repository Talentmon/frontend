import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import { num, shortDate } from '../adminApi';
import { CardHead, IconTile } from '../components/PageParts';

/** Everything that needs a decision, and the way to it. `waiting` is null while it loads, or when it couldn't be. */
const WaitingCard = ({ waiting }) => {
  const { matches, suggestions, reports, support, payments, disputes, freeCredits } = waiting || {};
  const more = matches ? matches.count - matches.names.length : 0;
  const items = [
    {
      title: 'Possible returning companies',
      icon: 'Building2',
      n: matches?.count,
      sub: `${matches?.names.join(', ')}${more > 0 ? ` and ${num(more)} more` : ''}`,
      to: '/admin/companies?show=matches',
    },
    {
      title: 'New suggestions',
      icon: 'Lightbulb',
      tone: 'violet',
      n: suggestions && suggestions.company + suggestions.candidate,
      sub: `Newest ${shortDate(suggestions?.newestAt)}`,
      to: suggestions?.candidate && !suggestions.company ? '/admin/suggestions?board=CANDIDATE' : '/admin/suggestions',
    },
    { title: 'Reports to decide', icon: 'Flag', tone: 'red', n: reports?.count, sub: `Waiting since ${shortDate(reports?.oldestAt)}`, to: '/admin/reviews' },
    { title: 'Requests waiting for an answer', icon: 'LifeBuoy', tone: 'blue', n: support?.count, sub: `Waiting since ${shortDate(support?.oldestAt)}`, to: '/admin/support' },
    { title: 'Payments without credits', icon: 'Wallet', n: payments?.count, sub: `Waiting since ${shortDate(payments?.oldestAt)}`, to: '/admin/payments' },
    { title: 'Disputes to look at', icon: 'Scale', tone: 'red', n: disputes?.count, sub: `Newest ${shortDate(disputes?.newestAt)}`, to: '/admin/payments' },
    // In prelaunch only: a company that finished its profile where Search is open already.
    ...(freeCredits?.count ? [{ title: 'Companies to check for a free Credit', icon: 'Gift', n: freeCredits.count, sub: `Hiring in ${freeCredits.countries.join(', ')}`, to: '/admin/countries?show=waiting' }] : []),
  ];

  return (
    <section className="card">
      <CardHead icon="Clock" title="Waiting for you" sub="What needs a decision from you or your team" />
      <div className="waiting">
        {items.map(({ title, icon, tone, n, sub, to }) => (
          <Link key={title} className="waiting-item" to={to}>
            <span className="waiting-icon">
              <IconTile icon={icon} tone={n ? tone : 'grey'} />
              {n > 0 && <span className="adp-count hot">{num(n)}</span>}
            </span>
            <div>
              <b>{title}</b>
              <span className="sub">{n === undefined ? '—' : n ? sub : 'Nothing waiting'}</span>
            </div>
            {n > 0 && <span className="waiting-go">Review<Icon name="ChevronRight" size={15} /></span>}
          </Link>
        ))}
      </div>
    </section>
  );
};

export default WaitingCard;
