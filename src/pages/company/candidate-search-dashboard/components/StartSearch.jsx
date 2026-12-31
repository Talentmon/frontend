import { useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { listed } from 'utils/listed';
import { EXAMPLE_CANDIDATE } from '../exampleCandidate';
import CandidateCard from './CandidateCard';
import ExampleCandidate, { ExampleTag } from './ExampleCandidate';
import s from '../styles/startSearch.module.scss';

/** A small candidate card, only grey shapes; `match`: how much of its ring is gold. `behind` the front one, it's paler. */
const DrawnCard = ({ x, y, match, behind }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="118" height="76" rx="12" fill="#fff" stroke="#e4e7ea" />
    <circle cx="22" cy="24" r="10" fill="#eef0f3" />
    <rect x="39" y="16" width="38" height="6" rx="3" fill="#d5dbe2" />
    <rect x="39" y="27" width="26" height="5" rx="2.5" fill="#e7eaee" />
    <g fill="none" strokeWidth="3.5">
      <circle cx="98" cy="24" r="8.5" stroke="#f0f1f4" />
      <circle cx="98" cy="24" r="8.5" stroke="#f0ae2e" strokeLinecap="round" strokeDasharray={`${match} 60`} transform="rotate(-90 98 24)" />
    </g>
    <rect x="12" y="46" width="94" height="18" rx="6" fill="#f4f6f8" />
    {behind && <rect x="-1" y="-1" width="120" height="78" rx="13" fill="#fffcf5" fillOpacity=".55" />}
  </g>
);

/** Three candidate cards and a magnifying glass. */
const Drawing = () => (
  <svg className={s.drawing} width="224" height="116" viewBox="0 0 224 116" aria-hidden="true">
    <DrawnCard x={4} y={34} match={26} behind />
    <DrawnCard x={100} y={34} match={18} behind />
    <DrawnCard x={52} y={14} match={46} />
    <g fill="none" strokeLinecap="round">
      <circle cx="166" cy="78" r="17" fill="#fffdf8" fillOpacity=".9" stroke="#0b1a2c" strokeWidth="4.5" />
      <path d="M178.5 90.5L191 103" stroke="#0b1a2c" strokeWidth="6.5" />
      <path d="M157 76a9.5 9.5 0 0 1 7-7" stroke="#f0ae2e" strokeWidth="3" />
    </g>
  </svg>
);

/** For who is new: the top of the example's card, and a button that opens the example. */
const NewHere = ({ onShow, autoFocus }) => (
  <section className={s.new} aria-labelledby="new-title">
    <div className={s.peek} aria-hidden="true" inert>
      <div className={s.peekCard}>
        <ExampleTag />
        <CandidateCard candidate={EXAMPLE_CANDIDATE} />
      </div>
    </div>
    <div className={s.newText}>
      <h2 id="new-title">New here?</h2>
      <p>See how a candidate looks and what each button does.</p>
      <button type="button" className={s.see} onClick={onShow} autoFocus={autoFocus}>
        <Icon name="Eye" size={19} />
        See an example
      </button>
    </div>
  </section>
);

/**
 * Search before the first filter: nobody shows, and nor does how many there are. The fields are in the filters;
 * `filtersOnLeft`: they stand beside this, not hidden behind the Filters button. `example`: useExampleCandidate's.
 */
const StartSearch = ({ filtersOnLeft, example, exampleShown, onShowExample, onHideExample }) => {
  // While other countries still wait for their CVs (prelaunch); null once Search is open everywhere.
  const openCountries = useCurrentUser().launch?.openCountries;
  // See an example and Hide example take each other's place, and the focus with it; not when the page opens.
  const [seen, setSeen] = useState(false);

  return (
    <div className={s.start}>
      <section className={s.panel} aria-labelledby="start-title">
        {filtersOnLeft && <span className={s.arrow} aria-hidden="true"><Icon name="ArrowLeft" size={26} strokeWidth={2.1} /></span>}
        <div className={s.panelText}>
          <h2 id="start-title">Who are you looking for?</h2>
          <p>
            Use the filters{filtersOnLeft && ' on the left'} to find the candidates you want: position, country, skills,
            salary and more. Click Apply filters to see who fits.
          </p>
          {openCountries && <p>Search is open in <b>{listed(openCountries)}</b> so far. From other countries you see people who work remotely or would relocate.</p>}
        </div>
        <Drawing />
      </section>

      <ContentSwap id={exampleShown}>
        {exampleShown ? (
          <div className={s.example}>
            <ExampleCandidate {...example} onHide={onHideExample} autoFocus />
          </div>
        ) : (
          <NewHere onShow={() => { setSeen(true); onShowExample(); }} autoFocus={seen} />
        )}
      </ContentSwap>
    </div>
  );
};

export default StartSearch;
