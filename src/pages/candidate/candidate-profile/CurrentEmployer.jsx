import { useCallback, useEffect, useRef, useState } from 'react';
import Combobox from 'components/ui/Combobox';
import ContentSwap from 'components/ui/ContentSwap';
import { listBlockOptions } from '../candidate-settings/settingsApi';
import { updateMyCandidate } from './candidateApi';

// Long enough to finish a word; leaving the field saves at once.
const SAVE_AFTER_MS = 800;
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Your status → Current employer: a company on Talentmon, picked from the list, or any other name. Search never
 * shows the candidate to the company of that name; one that is on Talentmon is linked too, so it stays that way under
 * another name. A name nobody has is kept, and the note says so.
 * `name` and `company` ({ id, name }, the linked one): as saved.
 */
const CurrentEmployer = ({ name = '', company = null, disabled }) => {
  const [value, setValue] = useState(name);
  const [answer, setAnswer] = useState({ name, company }); // the name last saved, and the company it is linked to
  const [companies, setCompanies] = useState([]);
  const [failed, setFailed] = useState(false);
  const typed = useRef(name);
  const saved = useRef(name.trim());
  const timer = useRef(null);
  const queue = useRef(Promise.resolve()); // one save after another, so the last one typed is the last one kept

  useEffect(() => {
    // Without the list the field still takes any name, and the backend links it.
    listBlockOptions().then((all) => setCompanies([...new Set(all.map((c) => c.name))])).catch(() => {});
  }, []);

  const save = useCallback(() => {
    clearTimeout(timer.current);
    const next = typed.current.trim();
    if (next === saved.current) return;
    saved.current = next;
    queue.current = queue.current.then(() => updateMyCandidate({ currentEmployerName: next })).then(
      ({ currentEmployerCompany }) => {
        setAnswer({ name: next, company: currentEmployerCompany });
        setFailed(false);
      },
      () => {
        saved.current = null; // whatever it is now, the next change or leaving the field saves it
        setFailed(true);
      },
    );
  }, []);
  // Leaving the page right after typing.
  useEffect(() => save, [save]);

  const change = (text) => {
    setValue(text);
    typed.current = text;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_AFTER_MS);
  };

  const employer = value.trim();
  // The linked one may not be on the list any more: it can have another name by now.
  const known = companies.some((c) => same(c, employer)) || (!!answer.company && same(answer.name, employer));
  const state = failed ? 'failed' : !employer ? 'none' : known ? 'hidden' : 'unknown';

  return (
    <div className="sb-employer">
      <div className="sb-emp-head">
        <label className="sb-label" htmlFor="curco">Current employer</label>
        {(state === 'hidden' || state === 'unknown') && (
          <span className={`sb-hidden${state === 'hidden' ? '' : ' no'}`}>
            {state === 'hidden' ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7.5 3v5.6c0 4.4-3.1 8.1-7.5 9.4-4.4-1.3-7.5-5-7.5-9.4V6z" /><path d="M9 12.2l2.1 2.1L15.2 10" /></svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M9 17H7A5 5 0 0 1 7 7M15 7h2a5 5 0 0 1 4 8M8 12h4M2 2l20 20" /></svg>
            )}
            {state === 'hidden' ? 'Hidden' : 'Not linked'}
          </span>
        )}
      </div>
      <div className="sb-emp-field" onBlur={save}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10" /><path d="M8 7h4M8 11h4M8 15h4" /><path d="M2 21h20" /></svg>
        <Combobox
          id="curco"
          value={value}
          onChange={change}
          options={companies}
          placeholder="Choose or type a company"
          disabled={disabled}
          aria-describedby="curco-note"
        />
      </div>
      <div id="curco-note">
      <ContentSwap id={state}>
        <p className={`sb-emp-note${failed ? ' failed' : ''}`}>
          {state === 'failed' && 'Your employer wasn’t saved. Check your connection, then change it again.'}
          {state === 'none' && <>Recruiters at your employer will never see your profile while you&rsquo;re looking.</>}
          {state === 'hidden' && <>Recruiters at <strong>{employer}</strong> will never see your profile while you&rsquo;re looking.</>}
          {state === 'unknown' && <><strong>{employer}</strong> isn&rsquo;t on Talentmon under this name, so no company is linked. Check again later: once it joins, pick it from the list.</>}
        </p>
      </ContentSwap>
      </div>
    </div>
  );
};

export default CurrentEmployer;
