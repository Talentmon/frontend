import { useCallback, useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import Skeleton, { BoneRows } from 'components/ui/Skeleton';
import Unfold from 'components/ui/Unfold';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import { FieldError, Hint, Segmented } from 'pages/company/company-profile-settings/components/FormBits';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { daysUntil, shortDate } from 'utils/formatDate';
import { findAccounts, getLaunch, updateLaunch } from '../../adminApi';
import { useTypedSearch } from '../../listAddress';
import s from '../settings.module.scss';

const MODES = [
  { value: 'PRELAUNCH', label: 'Prelaunch' },
  { value: 'LIVE', label: 'Live' },
];

const MODE_TEXT = {
  PRELAUNCH: 'Candidates make their CVs. Companies see Search with an example candidate, and what Credits will cost. They can’t search, bookmark, unlock or buy.',
  LIVE: 'Everything is open: every company can search, unlock and buy Credits.',
};

const QUESTION = {
  PRELAUNCH: {
    title: 'Switch to Prelaunch?',
    message: 'Every company loses Search, Bookmarked, Purchased and buying Credits, except the test companies below.\n\nNothing they have is deleted: it’s all there again when you switch to Live.',
    confirmLabel: 'Switch to Prelaunch',
  },
  LIVE: {
    title: 'Go Live?',
    message: 'Search opens for every company, in every country, right away.\n\nNobody gets a free Credit from this switch. To give it to the companies that waited, open Search from Countries instead.',
    confirmLabel: 'Go Live',
  },
};

// The shortest search the backend answers.
const SHORTEST = 2;

const messageOf = (err, fallback) => {
  const message = err?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
};

/** "2027-03-29", that many years from today. */
const dayFromNow = (years) => {
  const d = new Date();
  return [d.getFullYear() + years, String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

/** The first day a country can open, as companies see it. Saved when the field is left. */
const OpeningDay = ({ day, disabled, onSave }) => {
  const [draft, setDraft] = useState(day || '');
  const [error, setError] = useState('');
  const days = daysUntil(day);

  const save = (e) => {
    if (draft === day) return;
    if (!draft || !e.target.validity.valid) {
      setError('Pick a day from today on, at most two years ahead.');
      return;
    }
    onSave(draft);
  };

  return (
    <div className={styles.field}>
      <label className={styles.flabel} htmlFor="opensFrom">Earliest opening</label>
      <input
        id="opensFrom"
        type="date"
        className={error ? `${styles.finput} ${styles.finvalid} ${s.day}` : `${styles.finput} ${s.day}`}
        min={dayFromNow(0)}
        max={dayFromNow(2)}
        value={draft}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) => { setDraft(e.target.value); setError(''); }}
        onBlur={save}
        onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
      />
      <FieldError>{error}</FieldError>
      {!error && (
        <Hint>
          {days > 0
            ? `Companies see “Earliest opening in ${days} ${days === 1 ? 'day' : 'days'}”. Nothing opens by itself on that day.`
            : 'The day has come, so companies see “We’ll let you know when your country opens”. Nothing opens by itself.'}
        </Hint>
      )}
    </div>
  );
};

/** Finds a company to add to the ones that are always open. */
const AddCompany = ({ taken, busy, onAdd }) => {
  const [query, setQuery] = useState('');
  const [typed, setTyped] = useTypedSearch(query, setQuery);
  const [found, setFound] = useState(null); // { query, companies }, or { query, failed }

  const short = query.length < SHORTEST;
  useEffect(() => {
    if (short) {
      setFound(null);
      return undefined;
    }
    let current = true;
    findAccounts(query)
      .then((accounts) => current && setFound({ query, companies: accounts.filter((a) => a.kind === 'COMPANY') }))
      .catch(() => current && setFound({ query, failed: true }));
    return () => { current = false; };
  }, [query, short]);

  const companies = (found?.companies || []).filter((c) => !taken.includes(c.id));
  const add = async (company) => {
    if (await onAdd(company)) {
      setTyped('');
      setQuery('');
    }
  };

  return (
    <div className={`${styles.field} ${s.addCompany}`}>
      <label className={styles.flabel} htmlFor="addLiveCompany">Add a test company</label>
      <div className={styles.inputIcon}>
        <Icon name="Search" size={16} />
        <input
          id="addLiveCompany"
          className={styles.finput}
          type="search"
          autoComplete="off"
          placeholder="Name or email"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
      </div>
      <Unfold when={short || !found ? 'nothing' : `${found.query}|${companies.length}`}>
        {!short && found && (companies.length > 0 ? (
          <ul className={styles.devList}>
            {companies.map((company) => (
              <li className={styles.devRow} key={company.id}>
                <div className={styles.devMain}>
                  <div className={styles.devTitle}>{company.name}</div>
                  <div className={styles.devMeta}>{company.email}</div>
                </div>
                <button type="button" className={styles.btnSm} disabled={busy} onClick={() => add(company)}>
                  <Icon name="Plus" size={14} strokeWidth={2.4} />Add
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${styles.devNote} ${s.nobody}`} role="status">
            {found.failed ? 'The search didn’t work. Please try again.' : 'No other company by that name or email.'}
          </p>
        ))}
      </Unfold>
    </div>
  );
};

/**
 * Whether Talentmon is still collecting CVs or open to companies. Switching gives nobody Credits and takes nothing
 * away, so it can be tried as often as testing needs. Everything here saves as it changes; only the Owner changes it.
 */
const LaunchTab = ({ isOwner, fireToast }) => {
  const [launch, setLaunch] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDialog, askConfirm] = useConfirmDialog();

  const load = useCallback(() => {
    setFailed(false);
    getLaunch().then(setLaunch).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const save = async (patch, done) => {
    setBusy(true);
    try {
      setLaunch(await updateLaunch(patch));
      fireToast(done);
      return true;
    } catch (err) {
      fireToast(messageOf(err, 'Could not save — please try again.'), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const switchTo = async (mode) => {
    if (mode === launch.mode || !(await askConfirm({ ...QUESTION[mode], icon: 'Rocket' }))) return;
    await save({ mode }, mode === 'LIVE' ? 'Talentmon is live' : 'Talentmon is in prelaunch');
  };

  const companies = launch?.liveCompanies || [];
  const ids = companies.map((c) => c.id);
  const locked = busy || !isOwner;

  return (
    <div className={styles.stack}>
      <ContentSwap
        id={failed ? 'failed' : 'launch'}
        fallback={<div className={styles.card}><Skeleton part label="Loading the launch…"><BoneRows rows={3} icon={36} h={60} /></Skeleton></div>}
      >
        {failed && (
          <div className={styles.loadError} role="alert">
            <Icon name="CloudOff" size={22} />
            <div>
              <h2>Couldn’t load this</h2>
              <p>Check your connection and try again.</p>
            </div>
            <button type="button" className={styles.btnPrimary} onClick={load}>Try again</button>
          </div>
        )}
        {!failed && launch && (
          <div className={styles.stack}>
            <div className={styles.card}>
              <SectionHead icon="Rocket" title="Prelaunch or live" subtitle="What companies can do. Candidates have everything either way." />

              <span id="launchMode" className={styles.flabel}>Mode</span>
              <div className={s.mode}>
                <Segmented labelledBy="launchMode" options={MODES} value={launch.mode} onChange={switchTo} disabled={locked} />
              </div>
              <p className={s.modeText}>{MODE_TEXT[launch.mode]}</p>
              {launch.switchedAt && (
                <p className={s.switched}>Switched on {shortDate(launch.switchedAt)}{launch.switchedBy && ` by ${launch.switchedBy}`}</p>
              )}

              <Unfold when={launch.mode}>
                {launch.mode === 'PRELAUNCH' && (
                  <div className={s.opening}>
                    <OpeningDay
                      key={launch.opensFrom}
                      day={launch.opensFrom}
                      disabled={locked}
                      onSave={(opensFrom) => save({ opensFrom }, 'Earliest opening saved')}
                    />
                  </div>
                )}
              </Unfold>
            </div>

            <div className={styles.card}>
              <SectionHead icon="FlaskConical" title="Test companies" subtitle="Always live for them, whatever the switch says." />

              <LiveList as="ul" className={styles.devList} aria-label="Test companies">
                {companies.map((company) => (
                  <li className={styles.devRow} key={company.id}>
                    <span className={styles.devIcon} aria-hidden="true"><Icon name="Building2" size={18} /></span>
                    <div className={styles.devMain}>
                      <div className={styles.devTitle}>{company.name}</div>
                      <div className={styles.devMeta}>{company.email}</div>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        className={styles.btnSm}
                        disabled={busy}
                        aria-label={`Remove ${company.name}`}
                        onClick={() => save({ liveCompanyIds: ids.filter((id) => id !== company.id) }, `${company.name} follows the switch again`)}
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </LiveList>
              <Unfold when={companies.length === 0}>
                {companies.length === 0 && <p className={styles.devNote}>None yet.</p>}
              </Unfold>

              {isOwner && (
                <AddCompany
                  taken={ids}
                  busy={busy}
                  onAdd={(company) => save({ liveCompanyIds: [...ids, company.id] }, `${company.name} is always live`)}
                />
              )}
            </div>

            {!isOwner && (
              <div className={styles.readOnlyNote}>
                <Icon name="Lock" size={15} />
                Only the Owner can change this.
              </div>
            )}
          </div>
        )}
      </ContentSwap>

      {confirmDialog}
    </div>
  );
};

export default LaunchTab;
