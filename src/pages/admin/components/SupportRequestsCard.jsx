import { Link } from 'react-router';
import { count, shortDate } from '../adminApi';
import { requestStatus, requestType } from '../requests';
import { Badge, CardHead } from './PageParts';

/**
 * What a company or a candidate wrote to support, newest first (on its own page). `from`: COMPANY or CANDIDATE, whose
 * requests the links open on the Support page. `empty` says it when they never wrote.
 */
const SupportRequestsCard = ({ id, support, from, empty }) => (
  <section className="card" id={id}>
    <CardHead icon="LifeBuoy" title="Support requests" />
    <div className="card-body items">
      {!support.total && <p className="muted">{empty}</p>}
      {support.items.map((r) => {
        const { label, tone } = requestStatus(r.status);
        return (
          <div key={r.id} className="item request">
            <div className="item-line"><b>#{r.number} · {requestType(r.type)}</b><Badge dot tone={tone}>{label}</Badge></div>
            <p className="typed">{r.message}</p>
            <div className="item-line">
              <span className="muted small">{shortDate(r.createdAt)}</span>
              <Link className="link" to={`/admin/support?show=${r.status}&from=${from}`}>Open Support</Link>
            </div>
          </div>
        );
      })}
      {support.total > support.items.length && <p className="muted">And {count(support.total - support.items.length, 'older one')}.</p>}
    </div>
  </section>
);

export default SupportRequestsCard;
