import { dateTime } from '../adminApi';
import { CardHead, IconTile } from './PageParts';

/** What admins did with an account, newest first. rows: { key, icon, by, at, what, why }. */
const AdminRecord = ({ rows, empty }) => (
  <section className="card">
    <CardHead icon="ShieldCheck" title="What admins did" />
    <div className="card-body items">
      {!rows.length && <p className="muted">{empty}</p>}
      {rows.map(({ key, icon, by, at, what, why }) => (
        <div key={key} className="item done">
          <IconTile icon={icon} tone="grey" size="s" iconSize={17} />
          <div className="item-text">
            <div className="item-line"><b>{by || 'A former admin'}</b><span className="muted small">{dateTime(at)}</span></div>
            <span className="sub">{what}</span>
            {why && <span className="sub">“{why}”</span>}
          </div>
        </div>
      ))}
    </div>
  </section>
);

export default AdminRecord;
