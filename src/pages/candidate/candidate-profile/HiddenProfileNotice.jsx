import { useNavigate } from 'react-router';
import './searchGate.scss';

/**
 * "Talentmon hid your profile": on My CV while an admin keeps the profile from companies (Admin →
 * Candidates), with the reason they wrote. Only Talentmon can show it again, so it points to support.
 */
const HiddenProfileNotice = ({ reason }) => {
  const navigate = useNavigate();
  return (
    <section className="card search-gate is-hidden" aria-labelledby="hidden-profile-title">
      <div className="sg-head">
        <span className="sg-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3l18 18" />
            <path d="M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.6A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4.4-1.1" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          </svg>
        </span>
        <div className="sg-text">
          <h2 id="hidden-profile-title">Talentmon hid your profile from companies</h2>
          {reason && <p className="sg-reason">{reason}</p>}
          <p>If you think this is a mistake, write to support and we’ll look at it again.</p>
        </div>
        <button type="button" className="btn btn-gold sg-cta" onClick={() => navigate('/candidate-help#support')}>
          Contact support
        </button>
      </div>
    </section>
  );
};

export default HiddenProfileNotice;
