import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Toast from 'components/ui/Toast';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { cn } from 'utils/cn';
import { daysUntil } from 'utils/formatDate';
import { useMinWidth } from '../../candidate-filters/cvLayout';
import { CV_PUSH_MIN, FILTERS_BESIDE_MIN } from '../layout';
import CandidatePreviewDrawer from './CandidatePreviewDrawer';
import ExampleCandidate from './ExampleCandidate';
import FilterSidebar from './FilterSidebar';
import SearchToolbar from './SearchToolbar';
import useExampleCandidate from './useExampleCandidate';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/dashboard.module.scss';
import s from '../styles/prelaunch.module.scss';

/** Why there are no candidates yet, and when there will be. How many CVs there are so far is never said here. */
const OpensSoon = ({ goal, opensFrom }) => {
  const days = daysUntil(opensFrom);
  return (
    <section className={s.notice} aria-labelledby="opens-soon-title">
      <span className={s.noticeIcon} aria-hidden="true"><Icon name="Lock" size={20} /></span>
      <div className={s.noticeText}>
        <h2 id="opens-soon-title">Search opens soon</h2>
        <p>
          We’re collecting CVs first. {goal && <>Goal: <b>{formatNumber(goal)} worldwide</b>. </>}
          Countries that fill up faster open sooner.
        </p>
        <p>Set your filters and save them now. They’ll be ready when Search opens.</p>
      </div>
      <p className={s.noticeWhen}>
        {days > 0 ? (
          <>
            <span>Earliest opening in</span>
            <b>{days} {days === 1 ? 'day' : 'days'}</b>
          </>
        ) : <span>We’ll let you know when your country opens.</span>}
      </p>
    </section>
  );
};

/**
 * Search in prelaunch: the page companies will have, with nothing to search yet. The filters can be filled in and
 * saved but not applied, and where the results will be there is why, and an example candidate.
 */
const PrelaunchSearch = () => {
  const { launch } = useCurrentUser();
  const filtersBeside = useMinWidth(FILTERS_BESIDE_MIN);
  // Narrower, the filters slide in over the page, closed to begin with.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersCollapsed = !filtersBeside && !filtersOpen;
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message) => {
    setToastMsg(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600);
  };

  const [exampleShown, setExampleShown] = useState(true);
  const example = useExampleCandidate(showToast);
  // Shown again, it starts over: locked and not saved.
  const hideExample = () => {
    setExampleShown(false);
    example.reset();
  };

  const pushed = example.previewed && styles.previewOpen;

  return (
    <>
      <meta name="description" content="Find the ideal candidates for your positions using advanced search filters" />
      <div className={cn(styles.page, pushed)}>
        <div className={cn(styles.scrim, !filtersCollapsed && styles.show)} onClick={() => setFiltersOpen(false)} />

        <div className={cn(styles.body, pushed, filtersCollapsed && styles.filtersCollapsed)}>
          <FilterSidebar
            locked
            isCollapsed={filtersCollapsed}
            canCollapse={!filtersBeside}
            onToggleCollapse={() => setFiltersOpen(!filtersOpen)}
            onActiveCountChange={setActiveFiltersCount}
            onNotify={showToast}
          />

          <div className={cn(styles.main, pushed)}>
            <SearchToolbar
              idle
              isFilterCollapsed={filtersCollapsed}
              activeFiltersCount={activeFiltersCount}
              onToggleFilters={() => setFiltersOpen(!filtersOpen)}
            />

            <div className={cn(styles.results, s.results)}>
              <OpensSoon goal={launch?.goal} opensFrom={launch?.opensFrom} />
              <ContentSwap id={exampleShown}>
                {exampleShown ? (
                  <ExampleCandidate {...example.card} onHide={hideExample} />
                ) : (
                  // It takes the place of the button that was just pressed, and the focus with it.
                  <button type="button" className={s.exampleToggle} onClick={() => setExampleShown(true)} autoFocus>
                    <Icon name="Eye" size={16} />
                    See an example candidate
                  </button>
                )}
              </ContentSwap>
            </div>
          </div>
        </div>

        <CandidatePreviewDrawer {...example.drawer} pushBreakpoint={CV_PUSH_MIN} />

        <Toast message={toastMsg} />
      </div>
    </>
  );
};

export default PrelaunchSearch;
