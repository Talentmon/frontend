import { Link } from 'react-router';
import { REQUEST_STATUSES, REQUEST_TYPE_BY_VALUE } from '../../candidate/candidate-help/supportApi';
import { shortDate } from '../adminApi';
import { CardHead } from './PageParts';
import '../companies/companyPage.scss';

/** What a company or a candidate wrote to support, newest first (its own page). `empty` says it when they never did. */
const SupportRequestsCard = ({ support, empty }) => (
  <div className="card">
    <CardHead icon="LifeBuoy" title="Support requests">
      {support.total > 0 && <Link className="cp-link" to="/admin/support">Open Support</Link>}
    </CardHead>
    {!support.total && <p className="csub">{empty}</p>}
    <ul className="cp-list">
      {support.items.map((r) => {
        const status = REQUEST_STATUSES[r.status] || REQUEST_STATUSES.OPEN;
        return (
          <li key={r.id}>
            <div className="cp-text">
              <b>#{r.number} · {(REQUEST_TYPE_BY_VALUE[r.type] || REQUEST_TYPE_BY_VALUE.OTHER).short}</b>
              <span className="co-sub">{r.message}</span>
            </div>
            <div className="cp-right"><span className={`pill ${status.tone}`}>{status.label}</span><span className="co-sub">{shortDate(r.createdAt)}</span></div>
          </li>
        );
      })}
    </ul>
    {support.total > support.items.length && <p className="csub cp-rest">And {support.total - support.items.length} older.</p>}
  </div>
);

export default SupportRequestsCard;
