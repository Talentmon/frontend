import { useState } from 'react';
import Icon from 'components/AppIcon';
import Input from 'components/ui/Input';
import Select from 'components/ui/Select';
import Unfold from 'components/ui/Unfold';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { COUNTRY_OPTIONS } from 'utils/countries';
import { listed } from 'utils/listed';
import { hasActiveFilters } from './FilterSidebar';
import { useSearchDraft } from './searchDraft';
import ExampleCandidate from './ExampleCandidate';
import dashboard from '../styles/dashboard.module.scss';
import s from '../styles/startSearch.module.scss';

/**
 * Search before the first filter: nobody shows, and nor does how many there are. Position and country are the filters'
 * own fields (searchDraft.js), so Search takes whatever else is filled in there too. `example`: useExampleCandidate's.
 */
const StartSearch = ({ onSearch, example, exampleShown, onShowExample, onHideExample }) => {
  const [draft, setDraft] = useSearchDraft();
  const ready = hasActiveFilters(draft);
  // While other countries still wait for their CVs (prelaunch); null once Search is open everywhere.
  const openCountries = useCurrentUser().launch?.openCountries;
  // The link and the example's Hide take each other's place, and the focus with it; not when the page opens.
  const [seen, setSeen] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (ready) onSearch(draft);
  };

  return (
    <div className={s.start}>
      <form className={s.panel} onSubmit={handleSubmit} aria-labelledby="start-title">
        <div className={s.head}>
          <span className={s.icon} aria-hidden="true"><Icon name="Search" size={20} /></span>
          <div>
            <h2 id="start-title">Who are you looking for?</h2>
            <p>Start with a position or a country. Skills, salary, languages and the rest are in Filters.</p>
            {openCountries && <p>Search is open in <b>{listed(openCountries)}</b> so far. From other countries you see people who work remotely or would relocate.</p>}
          </div>
        </div>
        <div className={s.fields}>
          <div className={s.field}>
            <label htmlFor="start-position" className={dashboard.fieldLabel}>Position</label>
            <Input
              id="start-position"
              className={dashboard.fieldInput}
              placeholder="e.g. Frontend Developer"
              value={draft.position}
              onChange={(e) => setDraft({ ...draft, position: e.target.value })}
            />
          </div>
          <div className={s.field}>
            <label htmlFor="start-country" className={dashboard.fieldLabel}>Country</label>
            <Select
              id="start-country"
              options={COUNTRY_OPTIONS}
              value={draft.country}
              onChange={(country) => setDraft({ ...draft, country })}
              placeholder="Select country"
              multiple
              searchable
            />
          </div>
          <button
            type="submit"
            className={`${dashboard.applyFiltersBtn} ${s.submit}`}
            disabled={!ready}
            title={ready ? undefined : 'Type a position or pick a country first'}
          >
            <Icon name="Search" size={16} strokeWidth={2.4} />
            Search
          </button>
        </div>
      </form>

      <Unfold when={exampleShown}>
        {exampleShown ? (
          <ExampleCandidate {...example} onHide={onHideExample} autoFocus />
        ) : (
          <p className={s.new}>
            New here?{' '}
            <button type="button" onClick={() => { setSeen(true); onShowExample(); }} autoFocus={seen}>See an example</button>
          </p>
        )}
      </Unfold>
    </div>
  );
};

export default StartSearch;
