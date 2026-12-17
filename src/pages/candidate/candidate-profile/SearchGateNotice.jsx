import { useNavigate } from 'react-router';
import './searchGate.scss';

// What a CV needs before companies can find it in Search, in the backend's order
// (backend src/modules/candidates/search-ready.ts sends the missing ones as searchMissing).
const PARTS = [
  { key: 'basics', title: 'Basics', detail: 'name, position, city, country and phone' },
  { key: 'preferences', title: 'Work preferences', detail: 'work mode, type, salary minimum and notice period' },
  // A hidden summary (the CV editor's section menu) doesn't count, nor a hidden language or job.
  { key: 'summary', title: 'Summary', detail: 'a few sentences about you, shown on the CV' },
  { key: 'language', title: 'A language', detail: 'at least one, shown on the CV' },
  { key: 'experience', title: 'A job', detail: 'at least one, shown on the CV' },
];

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
);
const Plus = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M12 5v14M5 12h14" strokeLinecap="round" /></svg>
);

/**
 * "Companies can't find you yet": shown on My CV while the CV lacks one of the parts Search needs,
 * with each part ticked off or still to do. Nothing when the CV is complete or the candidate set
 * "Not interested" (hidden from search anyway).
 */
const SearchGateNotice = ({ missing, status }) => {
  const navigate = useNavigate();
  if (!Array.isArray(missing) || missing.length === 0 || status === 'off') return null;

  return (
    <section className="card search-gate" aria-labelledby="search-gate-title">
      <div className="sg-head">
        <span className="sg-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5M8 11h6" />
          </svg>
        </span>
        <div className="sg-text">
          <h2 id="search-gate-title">Companies can&apos;t find you yet</h2>
          <p>Your profile shows up in company search once your CV has all of this.</p>
        </div>
        <button type="button" className="btn btn-gold sg-cta" onClick={() => navigate('/candidate-profile/edit')}>
          Complete your CV
        </button>
      </div>
      <ul className="sg-list">
        {PARTS.map((part) => {
          const done = !missing.includes(part.key);
          return (
            <li key={part.key} className={`sg-item ${done ? 'done' : 'todo'}`}>
              <span className="ic">{done ? <Check /> : <Plus />}</span>
              <span>
                <b>{part.title}</b>
                <span className="sg-detail">{part.detail}</span>
              </span>
              <span className="sr-only">{done ? ' — done' : ' — still missing'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default SearchGateNotice;
