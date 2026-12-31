import { useMemo } from 'react';
import SectionShell from './SectionShell';
import Segmented from './Segmented';
import { TYPE_OPTS, SALARY_PERIODS, SALARIES_PER_YEAR, NOTICE_UNITS, fmtNum, salaryCheck, salaryInOtherPeriod } from './data';
import { MOST_USED_CURRENCIES, OTHER_CURRENCIES } from 'utils/currencies';
import { validateSalaryAmount } from 'utils/salaryNormalizationService';
import AmountInput from 'components/ui/AmountInput';
import FlagSelect from './FlagSelect';
import Dropdown from './Dropdown';
import { I } from './icons';

const toOpt = (c) => ({ value: c.code, iso: c.iso, label: c.code, title: c.name });
// Work mode as the design's three-way switch, in its order.
const MODES = [
  ['Remote', 'home'],
  ['Hybrid', 'swap'],
  ['On-site', 'office'],
].map(([mode, icon]) => ({
  value: mode,
  label: (
    <>
      <I name={icon} strokeWidth={1.9} />
      {mode}
    </>
  ),
}));
const SALARY_COUNTS = SALARIES_PER_YEAR.map((n) => ({ value: n, label: n }));
// The longest amounts that still fit the database as a yearly one, with 14 salaries.
const MAX_DIGITS = { month: 8, year: 9 };

const SwitchRow = ({ checked, icon, label, onChange }) => (
  <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
    <span className="wp-ic">
      <I name={icon} strokeWidth={1.7} />
    </span>
    <span className="ws-label">{label}</span>
    <span className="ws-switch" />
  </button>
);

/** The work preferences (CandWorkPrefs design): always the first section (no menu, no move). */
const PrefsSection = ({ sec, open, onToggleOpen, onChangeData }) => {
  const d = sec.data;
  const setValue = (key) => (v) => onChangeData(key, v);

  const currencyGroups = useMemo(
    () => [
      { label: 'Most used', options: MOST_USED_CURRENCIES.map(toOpt) },
      { label: 'All currencies', options: OTHER_CURRENCIES.map(toOpt) },
    ],
    []
  );

  // Net and gross for the period picked; under each, what it comes to in the other one.
  const currencyValidation = useMemo(
    () => validateSalaryAmount({ amount: d.salaryNet, currency: d.salaryCurrency }),
    [d.salaryNet, d.salaryCurrency]
  );
  const { error: pairError, warning: pairWarning } = salaryCheck(d);
  const salaryError = (currencyValidation.valid ? '' : currencyValidation.errors[0]) || pairError;
  const maxDigits = MAX_DIGITS[d.salaryPeriod] || MAX_DIGITS.month;
  const otherPeriod = d.salaryPeriod === 'year' ? 'month' : 'year';

  const amountField = ({ id, label, basis, key, placeholder, invalid }) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="wp-amount">
        <AmountInput
          id={id}
          placeholder={placeholder}
          value={d[key]}
          onChange={setValue(key)}
          maxDigits={maxDigits}
          aria-invalid={invalid}
          aria-describedby={`${id}-other`}
        />
        <span className="wp-currency">{d.salaryCurrency}</span>
      </span>
      <p id={`${id}-other`} className="wp-other">
        = <b>{fmtNum(salaryInOtherPeriod(d[key], d))}</b> {basis} / {otherPeriod}
      </p>
    </div>
  );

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
      className="prefs-card"
    >
      <div className="field">
        <label id="pref-mode">Work mode</label>
        <Segmented aria-labelledby="pref-mode" options={MODES} value={d.mode} onChange={setValue('mode')} />
      </div>

      <div className="wp-pair stacks">
        <div className="field">
          <label>Type</label>
          <Dropdown ariaLabel="Type" value={d.type} onChange={setValue('type')} options={TYPE_OPTS} placeholder="Select type" />
        </div>
        <div className="field">
          <label htmlFor="pref-notice">Availability</label>
          <div className="wp-notice">
            <input
              id="pref-notice"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              value={d.noticeNum || ''}
              onChange={(e) => onChangeData('noticeNum', e.target.value.replace(/\D/g, ''))}
            />
            <Dropdown ariaLabel="Notice period unit" value={d.noticeUnit} onChange={setValue('noticeUnit')} options={NOTICE_UNITS} />
          </div>
        </div>
      </div>

      <div className="wp-salary">
        <div className="ws-head">
          <span className="wp-ic">
            <I name="wallet" strokeWidth={1.9} />
          </span>
          <span className="ws-text">
            <span className="ws-title">Salary minimum</span>
            <span className="ws-sub">Companies that unlock you agree to offer at least this.</span>
          </span>
        </div>
        <div className="ws-body">
          <div className="wp-pair">
            <div className="field">
              <label>Currency</label>
              <FlagSelect ariaLabel="Currency" value={d.salaryCurrency} onChange={setValue('salaryCurrency')} groups={currencyGroups} wideFlags />
            </div>
            <div className="field">
              <label>Per</label>
              <Dropdown ariaLabel="Per month or per year" value={d.salaryPeriod} onChange={setValue('salaryPeriod')} options={SALARY_PERIODS} />
            </div>
          </div>
          <div className="wp-pair">
            {amountField({ id: 'pref-net', label: 'Net', basis: 'net', key: 'salaryNet', placeholder: 'Take-home pay', invalid: !!salaryError })}
            {amountField({ id: 'pref-gross', label: 'Gross', basis: 'gross', key: 'salaryGross', placeholder: 'Before tax', invalid: !!pairError })}
          </div>
          {salaryError && <span className="field-hint error">{salaryError}</span>}
          {!salaryError && pairWarning && <span className="field-hint warn">{pairWarning}</span>}
          <div className="wp-count">
            <span id="pref-salaries" className="wc-label">
              Salaries a year
            </span>
            <Segmented
              aria-labelledby="pref-salaries"
              options={SALARY_COUNTS}
              value={d.salariesPerYear || '12'}
              onChange={setValue('salariesPerYear')}
            />
            <p>Some countries pay 13 or 14 salaries a year — pick that and the yearly amount counts them.</p>
          </div>
        </div>
      </div>

      {/* Search-only preferences: never on the CV or the cards, only filters for companies. */}
      <div className="wp-switches">
        <SwitchRow checked={!!d.travelReady} icon="plane" label="Willing to business travel" onChange={setValue('travelReady')} />
        <SwitchRow checked={!!d.relocationReady} icon="truck" label="Willing to relocate" onChange={setValue('relocationReady')} />
      </div>
    </SectionShell>
  );
};

export default PrefsSection;
