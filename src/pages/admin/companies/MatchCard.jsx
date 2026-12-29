import { useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import { DELETION_REASON_LABEL, MATCH_SIGNAL_LABEL, STRONG_MATCH_SIGNALS, count, shortDate } from '../adminApi';
import { Rating } from '../components/moneyColumns';
import { Avatar, Badge } from '../components/PageParts';
import { fieldValue, PROFILE_FIELDS } from './profileFields';

const host = (url) => {
  if (!url) return null;
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
};
const emailDomains = (c) => [c.email, c.contactEmail].filter(Boolean).map((e) => e.split('@')[1]?.toLowerCase()).filter(Boolean);

const signalText = (signal, { company, deletedCompany }) => {
  const label = MATCH_SIGNAL_LABEL[signal] || signal;
  const shared = signal === 'EMAIL_DOMAIN' ? emailDomains(company).find((d) => emailDomains(deletedCompany).includes(d)) : signal === 'WEBSITE' && host(company.website);
  return shared ? `${label} · ${shared}` : label;
};

export const reviewsText = (reviews) => (reviews?.total ? <Rating value={reviews.averageRating} reviews={reviews.total} /> : <span className="muted nowrap">No reviews</span>);

/** A company that may be a deleted one come back: what they share, and the question whether they are the same. */
const MatchCard = ({ match, canEdit, saving, onDecide }) => {
  const [all, setAll] = useState(false);
  const { company, deletedCompany, signals } = match;
  const moving = deletedCompany.reviews?.total || 0;
  const reason = DELETION_REASON_LABEL[deletedCompany.deletionReason];

  const fields = PROFILE_FIELDS.map((field) => ({
    label: field.label,
    same: field.signals.some((s) => signals.includes(s)),
    ours: fieldValue(field, company),
    theirs: fieldValue(field, deletedCompany),
  }));
  const same = fields.filter((row) => row.same);
  const registered = { label: 'Registered', ours: shortDate(company.createdAt), theirs: shortDate(deletedCompany.createdAt) };
  const rest = [
    {
      label: 'Deleted',
      ours: '—',
      theirs: `${shortDate(deletedCompany.deletedAt)}${reason ? ` · ${reason}` : ''}${deletedCompany.deletionComment ? ` · “${deletedCompany.deletionComment}”` : ''}`,
    },
    { label: 'Reviews', ours: reviewsText(company.reviews), theirs: reviewsText(deletedCompany.reviews) },
    // Worth knowing before anything else: a suspended company that deleted its account and signed up again.
    deletedCompany.suspendedAt && { label: 'Suspended', ours: '—', theirs: <b className="red">{shortDate(deletedCompany.suspendedAt)} · “{deletedCompany.suspendedReason}”</b> },
  ].filter(Boolean);
  // What they share is always on top; the rest of the profile only when asked for.
  const rows = all ? [...same, ...fields.filter((row) => !row.same), registered, ...rest] : [...same, ...rest];

  return (
    <section className="card match">
      <div className="card-head match-head">
        <span className="match-avatars"><Avatar id={company.id} name={company.name} size="m" /><Avatar id={deletedCompany.id} name={deletedCompany.name} size="m" /></span>
        <div className="card-title">
          <h2>
            <Link className="name-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>{' '}
            <span className="muted">looks like</span>{' '}
            <Link className="name-link" to={`/admin/companies/${deletedCompany.id}`}>{deletedCompany.name}</Link>
          </h2>
          <p>Suggested {shortDate(match.createdAt)} · {same.length} of {fields.length} details match</p>
        </div>
        <div className="match-signals">
          {[...signals].sort((a, b) => STRONG_MATCH_SIGNALS.has(b) - STRONG_MATCH_SIGNALS.has(a)).map((s) => (
            <span key={s} className={STRONG_MATCH_SIGNALS.has(s) ? 'strong-signal' : undefined}><Icon name="Check" size={14} aria-hidden="true" />{signalText(s, match)}</span>
          ))}
        </div>
      </div>

      <ContentSwap id={all} className="tray-scroll">
        <table className="compare" aria-label="New company and deleted company side by side">
          <thead>
            <tr>
              <th scope="col" style={{ width: '20%' }}>Detail</th>
              <th scope="col" style={{ width: '40%' }}>New company <Badge dot tone="green">Active</Badge></th>
              <th scope="col" style={{ width: '40%' }}>Deleted company <Badge dot>Deleted</Badge></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className={row.same ? 'same' : undefined}>
                <th scope="row"><span className="muted">{row.label}</span>{row.same && <Icon name="Check" size={16} role="img" aria-label="matches" />}</th>
                <td>{row.ours}</td>
                <td>{row.theirs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ContentSwap>

      <div className="card-foot">
        <button type="button" className="btn compact" aria-expanded={all} onClick={() => setAll((on) => !on)}>
          {all ? 'Show only what matches' : `Show all ${fields.length + 1 + rest.length} rows`}
        </button>
        {canEdit && (
          <div className="actions">
            <span className="match-question">Is this the same company?</span>
            <button type="button" className="btn" disabled={!!saving} onClick={() => onDecide(match, false)}>
              {saving && !saving.same ? 'Saving…' : 'No, different companies'}
            </button>
            <button type="button" className="btn primary" disabled={!!saving} onClick={() => onDecide(match, true)}>
              <Icon name="Check" size={17} />{saving?.same ? 'Saving…' : moving > 0 ? `Yes — move ${count(moving, 'review')}` : 'Yes, same company'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default MatchCard;
