import { useEffect, useState } from 'react';
import Unfold from 'components/ui/Unfold';
import apiClient from 'lib/apiClient';
import { daysUntil } from 'utils/formatDate';
import { listed } from 'utils/listed';

// From ten thousand up the thousands stand apart, with a space: neither a dot nor a comma, which people of different
// countries read differently (user, 2026-12-31).
const apart = (n) => (n < 10000 ? String(n) : n.toLocaleString('en-US').replaceAll(',', '\u00a0'));

// Under the hero while Talentmon collects CVs: the goal and the earliest day Search can open for companies.
// Asked for when the page opens, so it isn't in the prerendered page; once Search is open there is no strip.
const CollectingStrip = () => {
  const [launch, setLaunch] = useState(null); // { prelaunch, goal, opensFrom, cvs (null while there are too few to say), openCountries }

  useEffect(() => {
    let current = true;
    apiClient.get('/launch').then(({ data }) => current && setLaunch(data), () => {}); // the page is whole without it
    return () => { current = false; };
  }, []);

  const days = daysUntil(launch?.opensFrom);
  const { goal, cvs, openCountries } = launch || {};
  return (
    <Unfold when={!!launch?.prelaunch}>
      {launch?.prelaunch && (
        <section className="collecting" aria-label="When Search opens for companies">
          <p className="collecting-goal">
            <b>Goal: {apart(goal)} CVs worldwide</b>
            {days > 0 && <span>Earliest opening in <b>{days} {days === 1 ? 'day' : 'days'}</b></span>}
          </p>
          {cvs !== null && (
            <p className="collecting-count">
              <span className="collecting-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (100 * cvs) / goal)}%` }} /></span>
              {apart(cvs)} so far
            </p>
          )}
          <p>
            Countries that fill up faster open sooner.
            {openCountries.length > 0 && <> Companies already search in <b>{listed(openCountries)}</b>.</>}
          </p>
        </section>
      )}
    </Unfold>
  );
};

export default CollectingStrip;
