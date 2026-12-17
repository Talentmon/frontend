import { useMemo } from 'react';
import SectionShell from './SectionShell';
import { TYPE_OPTS, SALARY_PERIODS, SALARIES_PER_YEAR, NOTICE_UNITS, fmtNum, salaryCheck, salaryOtherPeriod } from './data';
import { MOST_USED_CURRENCIES, OTHER_CURRENCIES } from 'utils/currencies';
import { validateSalaryAmount } from 'utils/salaryNormalizationService';
import FlagSelect from './FlagSelect';
import Dropdown from './Dropdown';
import { I } from './icons';

const toOpt = (c) => ({ value: c.code, iso: c.iso, label: c.code, title: c.name });
// Work mode as the design's three-way switch, in its order.
const MODES = ['Remote', 'Hybrid', 'On-site'];

const Toggle = ({ checked, label, onChange }) => (
  <button type="button" role="checkbox" aria-checked={checked} className={`pref-check${checked ? ' on' : ''}`} onClick={() => onChange(!checked)}>
    <span className="pc-box">{checked && <I name="check" strokeWidth={3} />}</span>
    {label}
  </button>
);

/** The work preferences: always the first section (no menu, no move). */
const PrefsSection = ({ sec, open, onToggleOpen, onChangeData }) => {
  const d = sec.data;
  const set = (key) => (e) => onChangeData(key, e.target.value);
  const setValue = (key) => (v) => onChangeData(key, v);

  const currencyGroups = useMemo(
    () => [
      { label: 'Most used', options: MOST_USED_CURRENCIES.map(toOpt) },
      { label: 'All currencies', options: OTHER_CURRENCIES.map(toOpt) },
    ],
    []
  );

  // Net and gross for the period picked; the other period is worked out below.
  const currencyValidation = useMemo(
    () => validateSalaryAmount({ amount: d.salaryNet, currency: d.salaryCurrency }),
    [d.salaryNet, d.salaryCurrency]
  );
  const { error: pairError, warning: pairWarning } = salaryCheck(d);
  const salaryError = (currencyValidation.valid ? '' : currencyValidation.errors[0]) || pairError;
  const other = salaryOtherPeriod(d);

  return (
    <SectionShell
      sectionKey={sec.id}
      icon={sec.icon}
      title={sec.title}
      meta="Mode, salary, availability"
      renamable={false}
      movable={false}
      open={open}
      onToggleOpen={onToggleOpen}
    >
      <div className="field">
        <label id="pref-mode">Work mode</label>
        <div className="ed-seg" role="radiogroup" aria-labelledby="pref-mode">
          {MODES.map((mode) => (
            <button key={mode} type="button" role="radio" aria-checked={d.mode === mode} className={d.mode === mode ? 'on' : ''} onClick={() => onChangeData('mode', mode)}>
              {mode}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>Type</label>
        <Dropdown ariaLabel="Type" value={d.type} onChange={setValue('type')} options={TYPE_OPTS} placeholder="Select type" />
      </div>

      <div className={`salary-box${salaryError ? ' invalid' : ''}`}>
        <span className="sb-title">Salary minimum</span>
        <div className="fgrid">
          <div className="field">
            <label>Currency</label>
            <FlagSelect ariaLabel="Currency" value={d.salaryCurrency} onChange={(v) => onChangeData('salaryCurrency', v)} groups={currencyGroups} />
          </div>
          <div className="field">
            <label>Per</label>
            <Dropdown ariaLabel="Per month or per year" value={d.salaryPeriod} onChange={setValue('salaryPeriod')} options={SALARY_PERIODS} />
          </div>
          <div className="field">
            <label htmlFor="pref-net">Net</label>
            <input
              id="pref-net"
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Take-home pay"
              value={d.salaryNet || ''}
              onChange={set('salaryNet')}
              aria-invalid={!!salaryError}
            />
          </div>
          <div className="field">
            <label htmlFor="pref-gross">Gross</label>
            <input
              id="pref-gross"
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Before tax"
              value={d.salaryGross || ''}
              onChange={set('salaryGross')}
              aria-invalid={!!pairError}
            />
          </div>
        </div>
        <div className="salary-calc">
          <span className="sc-text">
            {other && (
              <>
                = <b>{fmtNum(other.net)}</b> net · <b>{fmtNum(other.gross)}</b> gross / {other.period}
              </>
            )}
          </span>
          <span className="sc-count">
            <Dropdown
              className="salary-count"
              ariaLabel="Salaries a year"
              value={d.salariesPerYear || '12'}
              onChange={setValue('salariesPerYear')}
              options={SALARIES_PER_YEAR}
            />
            salaries
          </span>
        </div>
        {salaryError && <span className="field-hint error">{salaryError}</span>}
        {!salaryError && pairWarning && <span className="field-hint warn">{pairWarning}</span>}
        <span className="field-hint">
          Companies that unlock you agree to offer at least this. Some countries pay 13 or 14 salaries a year — pick that and the yearly amount counts them.
        </span>
      </div>

      <div className="notice-row">
        <div className="field notice-num">
          <label htmlFor="pref-notice">Availability</label>
          <input id="pref-notice" type="number" min="0" inputMode="numeric" placeholder="e.g. 2" value={d.noticeNum || ''} onChange={set('noticeNum')} />
        </div>
        <div className="field">
          <Dropdown ariaLabel="Notice period unit" value={d.noticeUnit} onChange={setValue('noticeUnit')} options={NOTICE_UNITS} />
        </div>
      </div>

      {/* Search-only preferences: never on the CV or the cards, only filters for companies. */}
      <div className="pref-checks">
        <Toggle checked={!!d.travelReady} label="Willing to business travel" onChange={(v) => onChangeData('travelReady', v)} />
        <Toggle checked={!!d.relocationReady} label="Willing to relocate" onChange={(v) => onChangeData('relocationReady', v)} />
      </div>
    </SectionShell>
  );
};

export default PrefsSection;
