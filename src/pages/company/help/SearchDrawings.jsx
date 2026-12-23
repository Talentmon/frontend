import Icon from 'components/AppIcon';
import { cn } from 'utils/cn';
import { Tile } from './CompanyHelpParts';
import x from './styles/companyHelp.module.scss';

// Help → Search: the drawings that explain the filters and Match (CoHelp2 mockup).
// They only illustrate: nothing in them can be clicked. Match follows backend
// candidate-search/match-score.ts; keep the words in step with it.

/** The filter groups, one row each: name on the left, what it does on the right. */
export const FilterRows = ({ rows }) => (
  <div className={x.filterRows}>
    {rows.map((row) => (
      <div key={row.name} className={x.filterRow}>
        <span className={x.filterName}>
          <Tile icon={row.icon} size={36} />
          <b>{row.name}</b>
        </span>
        <span className={x.filterText}>{row.text}</span>
      </div>
    ))}
  </div>
);

/** A card: icon and title, the text, and a little drawing at its foot. */
export const DemoCard = ({ icon, title, children, demo, center = false }) => (
  <div className={x.demoCard}>
    <span className={x.cellHead}>
      <Tile icon={icon} />
      <b>{title}</b>
    </span>
    <span className={x.cellText}>{children}</span>
    {demo && <div className={cn(x.demo, center && x.demoCenter)}>{demo}</div>}
  </div>
);

/** A chip in a drawing. `tone`: plain, green, red, gold or dashed. `grow`: shares the row. */
export const Pill = ({ tone = 'plain', grow = true, icon, children }) => (
  <span className={cn(x.pill, x[`pill_${tone}`], grow && x.pillGrow)}>
    {tone === 'green' && <Icon name="Check" size={12} strokeWidth={3} />}
    {tone === 'red' && <Icon name="X" size={11} strokeWidth={2.8} />}
    {icon && <Icon name={icon} size={12} strokeWidth={2.2} />}
    {children}
  </span>
);

const Arrow = () => <Icon name="ArrowRight" size={14} strokeWidth={2.2} className={x.arrow} />;

const Result = ({ wide = false, children }) => <span className={cn(x.result, wide && x.resultWide)}>{children}</span>;

export const ApplyDemo = () => (
  <>
    <Pill grow={false} icon="Search">Position</Pill>
    <Pill grow={false}>City</Pill>
    <Pill grow={false}>Salary</Pill>
    <Arrow />
    <span className={x.applyBtn}>Apply filters</span>
  </>
);

export const EveryFilterDemo = () => (
  <>
    <Pill tone="green">Position</Pill>
    <Pill tone="green">Skills</Pill>
    <Pill tone="green">Salary</Pill>
    <Arrow />
    <span className={x.inResults}>In results</span>
  </>
);

export const MatchAnyDemo = () => (
  <>
    <Pill>React</Pill>
    <Pill>TypeScript</Pill>
    <span className={x.segment}>
      <span className={x.segmentOn}>Match any</span>
      <span>Match all</span>
    </span>
  </>
);

export const CitiesDemo = () => (
  <span className={x.cityField}>
    <Pill tone="gold">Belgrade <Icon name="X" size={10} strokeWidth={2.6} className={x.pillX} /></Pill>
    <Pill tone="gold">Novi Sad <Icon name="X" size={10} strokeWidth={2.6} className={x.pillX} /></Pill>
    <span className={x.cityAdd}>Add a city…</span>
  </span>
);

const Tick = ({ children }) => (
  <span className={x.tick}>
    <span className={x.tickBox}><Icon name="Check" size={12} strokeWidth={3} /></span>
    {children}
  </span>
);

export const ListsDemo = () => (
  <>
    <Pill><span className={x.pillKey}>Category</span>Frontend</Pill>
    <Arrow />
    <Tick>React</Tick>
    <Tick>Vue</Tick>
    <span className={x.selectAll}>Select all</span>
  </>
);

export const WholeWordsDemo = () => (
  <>
    <span className={x.demoLabel}>Skill: <b>Java</b></span>
    <Arrow />
    <Pill tone="green">Java</Pill>
    <Pill tone="red">JavaScript</Pill>
  </>
);

// ----- Match -----

const RING_R = 18;
const RING_LENGTH = 2 * Math.PI * RING_R;

/** The Match ring of a card: green at 100%, gold below. */
export const Ring = ({ value }) => (
  <span className={x.ring} role="img" aria-label={`${value}% match`}>
    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <circle cx="23" cy="23" r={RING_R} className={x.ringTrack} />
      <circle
        cx="23"
        cy="23"
        r={RING_R}
        className={cn(x.ringValue, value === 100 && x.ringFull)}
        strokeDasharray={`${(value / 100) * RING_LENGTH} ${RING_LENGTH}`}
      />
    </svg>
    <span>{value}%</span>
  </span>
);

const BEST_FIRST = [
  { match: 100, has: ['React', 'TypeScript', 'Jest'], misses: [] },
  { match: 67, has: ['React', 'TypeScript'], misses: ['Jest'] },
  { match: 33, has: ['React'], misses: ['TypeScript', 'Jest'] },
];

/** Three results, best match first. */
export const BestFirst = () => (
  <div className={x.bestFirst}>
    <div className={x.bestHead}>
      <Icon name="ArrowUpDown" size={14} strokeWidth={2.2} />
      Best match first
    </div>
    {BEST_FIRST.map((row, index) => (
      <div key={row.match} className={x.bestRow}>
        <span className={cn(x.rank, index === 0 && x.rankFirst)}>{index + 1}</span>
        <Ring value={row.match} />
        <span className={x.bestChips}>
          {row.has.map((skill) => <Pill key={skill} tone="green" grow={false}>{skill}</Pill>)}
          {row.misses.map((skill) => <Pill key={skill} tone="dashed" grow={false}>{skill}</Pill>)}
        </span>
      </div>
    ))}
  </div>
);

const POSITION_BARS = [
  { label: 'Headline or current job', value: 100 },
  { label: 'Earlier job only', value: 50 },
  { label: '2 of 3 jobs', value: 75 },
];

export const PositionDemo = () => (
  <div className={x.bars}>
    {POSITION_BARS.map((bar) => (
      <div key={bar.label} className={x.bar}>
        <span>{bar.label}</span>
        <span className={x.barTrack}>
          <span className={cn(x.barFill, bar.value === 100 && x.barFull)} style={{ width: `${bar.value}%` }} />
        </span>
        <b>{bar.value}%</b>
      </div>
    ))}
  </div>
);

export const SkillsDemo = () => (
  <>
    <Pill tone="green">React</Pill>
    <Pill tone="green">TypeScript</Pill>
    <Pill tone="dashed">Jest</Pill>
    <Arrow />
    <Result>67%</Result>
  </>
);

/** One of two picked: the first found, the second not → 50%. */
export const HalfDemo = ({ has, misses }) => (
  <>
    <Pill tone="green">{has}</Pill>
    <Pill tone="dashed">{misses}</Pill>
    <Result wide>50%</Result>
  </>
);

/** A range whose better end counts 100% and the other 50%. `better`: left or right. */
export const RangeDemo = ({ from, to, label, better }) => (
  <div className={x.range}>
    <div className={x.rangeEnds}>
      <span className={x.rangeEnd}>
        <b>{from}</b>
        <span className={better === 'left' ? x.rangeTop : undefined}>{better === 'left' ? '100%' : '50%'}</span>
      </span>
      <span className={x.rangeLabel}>{label}</span>
      <span className={cn(x.rangeEnd, x.rangeEndRight)}>
        <b>{to}</b>
        <span className={better === 'right' ? x.rangeTop : undefined}>{better === 'right' ? '100%' : '50%'}</span>
      </span>
    </div>
    <span className={cn(x.rangeBar, better === 'left' && x.rangeBarLeft)} />
  </div>
);

const ONLY_FILTERS = ['Industry', 'Location', 'Education', 'Status', 'Preferences'];

/** Skills 100% + Languages 50% = 75% Match; and what only filters. */
export const MatchAverage = () => (
  <div className={x.average}>
    <div className={x.sum}>
      <span className={x.sumPart}><span>Skills</span><b>100%</b></span>
      <span className={x.sumSign}>+</span>
      <span className={x.sumPart}><span>Languages</span><b>50%</b></span>
      <span className={x.sumSign}>=</span>
      <span className={x.sumResult}>
        <Ring value={75} />
        <span>Match</span>
      </span>
    </div>
    <div className={x.onlyFilters}>
      <span className={x.onlyLabel}><Icon name="Filter" size={13} strokeWidth={2.2} />Only filters</span>
      <span className={x.onlyChips}>
        {ONLY_FILTERS.map((name) => <span key={name}>{name}</span>)}
      </span>
    </div>
  </div>
);

const RANK_GROUPS = [
  { icon: 'Euro', name: 'Salary', options: ['Lower is better', 'Higher is better', 'No preference'] },
  { icon: 'CalendarDays', name: 'Years of experience', options: ['More is better', 'Fewer is better', 'No preference'] },
];

/** The Match card's two choices in Filter settings, the first option picked. */
export const RankChoices = () => (
  <div className={x.choices}>
    {RANK_GROUPS.map((group) => (
      <div key={group.name} className={x.choiceGroup}>
        <span className={x.choiceName}><Icon name={group.icon} size={15} strokeWidth={2} />{group.name}</span>
        {group.options.map((option, index) => (
          <span key={option} className={cn(x.choice, index === 0 && x.choiceOn)}>
            <span className={x.radio} />
            {option}
          </span>
        ))}
      </div>
    ))}
  </div>
);
