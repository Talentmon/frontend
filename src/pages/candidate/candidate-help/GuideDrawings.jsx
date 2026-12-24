import Icon from 'components/AppIcon';
import { cn } from 'utils/cn';
import { Panel, Tile } from 'pages/company/help/HelpPanels';
import g from './styles/guideDrawings.module.scss';

// The candidate guide's own drawings and lists, per the CandHelp1-3 mockups (2026-12-24).
// They only illustrate: nothing in them can be clicked. My ratings has its own in RatingParts.

// The seven steps of Profile strength (candidate-profile's strength ring).
const STRENGTH = ['Basics', 'A job', 'Three jobs', 'Education', 'Three skills', 'A language', 'Summary 200+'];

export const StrengthSteps = () => (
  <ul className={g.strength} aria-label="The seven steps">
    {STRENGTH.map((step) => (
      <li key={step}>
        <span className={g.strengthCheck}><Icon name="Check" size={11} strokeWidth={3} /></span>
        {step}
      </li>
    ))}
  </ul>
);

/** A cream note with an icon beside the text. */
export const CreamNote = ({ icon, children }) => (
  <div className={g.creamNote}>
    <Icon name={icon} size={16} strokeWidth={2.2} />
    <span>{children}</span>
  </div>
);

// What a company sees before and after the unlock (backend candidate-search strips the rest).
const BEFORE = ['Position', 'Years of experience', 'Location', 'Status', 'Work preferences', 'Salary minimum', 'Your summary'];
const AFTER = ['Your name and photo', 'Phone, email and LinkedIn', 'The names of your employers', 'Your websites and links'];

/** Anonymous CV on the left, what only the Unlocked CV adds on the right. */
export const CvVersions = () => (
  <Panel>
    <div className={g.versions}>
      <div className={g.version}>
        <div className={g.versionHead}>
          <Tile icon="Eye" tone="green" size={40} />
          <h3>Anonymous CV, before the unlock</h3>
        </div>
        <ul className={cn(g.versionList, g.versionList2)}>
          {BEFORE.map((item) => (
            <li key={item}><Icon name="Check" size={15} strokeWidth={2.8} />{item}</li>
          ))}
          <li className={g.versionRest}>
            <Icon name="Check" size={15} strokeWidth={2.8} />
            Every section of your CV, without the names of your employers
          </li>
        </ul>
      </div>
      <div className={cn(g.version, g.versionInk)}>
        <div className={g.versionHead}>
          <Tile icon="LockOpen" tone="night" size={40} />
          <h3>Only in the Unlocked CV</h3>
        </div>
        <ul className={g.versionList}>
          {AFTER.map((item) => (
            <li key={item}><Icon name="Lock" size={15} strokeWidth={2.1} />{item}</li>
          ))}
        </ul>
      </div>
    </div>
  </Panel>
);

// Work preferences → Salary minimum: both amounts are given, so Net and Gross are both on.
const SALARY_ROWS = [
  { label: 'Period', options: ['Per month', 'Per year'], on: ['Per month'] },
  { label: 'Amounts', options: ['Net', 'Gross'], on: ['Net', 'Gross'] },
  { label: 'Salaries a year', options: ['12', '13', '14'], on: ['12'] },
];

export const SalaryForm = () => (
  <div
    className={g.salary}
    role="img"
    aria-label="Salary minimum: per month or per year, net and gross, and 12, 13 or 14 salaries a year"
  >
    <span className={g.salaryHead}><Icon name="Wallet" size={16} />Salary minimum</span>
    {SALARY_ROWS.map((row) => (
      <div key={row.label} className={g.salaryRow}>
        <span className={g.salaryLabel}>{row.label}</span>
        <span className={g.segments}>
          {row.options.map((option) => (
            <span key={option} className={cn(g.segment, row.on.includes(option) && g.segmentOn)}>{option}</span>
          ))}
        </span>
      </div>
    ))}
  </div>
);

const TRACK = [
  { icon: 'Phone', label: 'Contacted' },
  { icon: 'MessageSquare', label: 'Interviewed' },
  { icon: 'Check', label: 'Hired' },
  { icon: 'Star', label: 'You rate it', last: true },
];

/** The company's steps after the unlock, and yours at the end. */
export const HiringTrack = () => (
  <ol className={g.track}>
    {TRACK.map((step) => (
      <li key={step.label}>
        <span className={cn(g.trackDot, step.last && g.trackDotGold)}><Icon name={step.icon} size={17} /></span>
        <span className={g.trackLabel}>{step.label}</span>
      </li>
    ))}
  </ol>
);
