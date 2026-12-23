import Icon from 'components/AppIcon';
import { Stars } from 'pages/candidate/candidate-help/CandidateHelpParts';
import c from 'pages/candidate/candidate-help/styles/candidateHelp.module.scss';
import { cn } from 'utils/cn';
import x from './styles/companyHelp.module.scss';

// The company guide's own blocks, per the CoHelp1-4 mockups (2026-12-23). The section frame,
// cards, callouts and the flow are the candidate guide's (the same look); the screenshots
// (Figure), "On this page" (Toc) and the lightbox stay the shared ones from HelpParts.
// The drawings only illustrate: nothing in them can be clicked.

const TILE_ICON = { 30: 15, 34: 16, 36: 17, 40: 19 };

/** An icon in a rounded square. `tone`: gold, ink, green or grey. `size`: 30, 34, 36 or 40. */
export const Tile = ({ icon, tone = 'gold', size = 34 }) => (
  <span className={cn(x.tile, x[`t${size}`], tone !== 'gold' && x[`t${tone[0].toUpperCase()}${tone.slice(1)}`])}>
    <Icon name={icon} size={TILE_ICON[size]} strokeWidth={tone === 'ink' ? 2 : 1.9} />
  </span>
);

/** A panel's title: a 40px tile and an h3. */
export const HeadTitle = ({ icon, children }) => (
  <div className={x.headTitle}>
    <Tile icon={icon} size={40} />
    <h3>{children}</h3>
  </div>
);

/** A bordered panel. `small`: 18px corners instead of 20. */
export const Panel = ({ small = false, className, children }) => (
  <div className={cn(x.panel, small && x.panelSm, className)}>{children}</div>
);

/** Icon tile and title on one line, the text under both; no frame of its own. */
export const Cell = ({ icon, title, text, tone }) => (
  <div className={x.cell}>
    <span className={x.cellHead}>
      <Tile icon={icon} tone={tone} />
      <b>{title}</b>
    </span>
    <span className={x.cellText}>{text}</span>
  </div>
);

/**
 * Rows of cells split by thin lines, inside a panel. `rows`: arrays of Cell props.
 * `divided`: a line above the first row too. `compact`: tighter cells (a list of one per row).
 */
export const CellRows = ({ rows, divided = false, compact = false }) => (
  <div className={cn(divided && x.cellRowsDivided, compact && x.cellRowsCompact)}>
    {rows.map((row) => (
      <div key={row[0].title} className={x.cellRow} style={{ '--cols': row.length }}>
        {row.map((cell) => <Cell key={cell.title} {...cell} />)}
      </div>
    ))}
  </div>
);

/** The small notes at the foot of a panel: icon beside the text, two per row. */
export const Notes = ({ items }) => (
  <div className={x.notes}>
    {items.map((item, index) => (
      <div key={index} className={x.note}>
        <Tile icon={item.icon} size={30} />
        <span>{item.text}</span>
      </div>
    ))}
  </div>
);

/**
 * A panel with text beside a screenshot's column (`width` px; it stacks on narrow screens).
 * `figureFirst`: the screenshot on the left. `bare`: the text side has no padding (cells fill it).
 * `tall`: a long text beside a tall screenshot; it starts at the top and its last block sits at the bottom.
 * `foot` goes under both, across the panel.
 */
export const ShotPanel = ({ figure, width = 400, figureFirst = false, bare = false, tall = false, foot, children }) => (
  <Panel>
    <div className={cn(x.shotPanel, figureFirst && x.shotPanelFirst, tall && x.shotPanelTall)} style={{ '--shot': `${width}px` }}>
      <div className={cn(x.shotPanelText, bare && x.shotPanelBare)}>{children}</div>
      <div className={x.shotPanelFig}>{figure}</div>
    </div>
    {foot}
  </Panel>
);

/** A framed list, an icon tile and a short line per row (Hiring feedback, the Reputation tab). */
const IconList = ({ items }) => (
  <ul className={x.iconList}>
    {items.map((item) => (
      <li key={item.icon}><Tile icon={item.icon} size={30} /><span>{item.text}</span></li>
    ))}
  </ul>
);

/** A screenshot's column (`width` px) beside content, no frame; it stacks on narrow screens. */
export const FigRow = ({ figure, width, figureFirst = false, children }) => (
  <div className={cn(x.figRow, figureFirst && x.figRowFirst)} style={{ '--shot': `${width}px` }}>
    <div className={x.figRowBody}>{children}</div>
    <div className={x.figRowFig}>{figure}</div>
  </div>
);

/** Numbered steps in a row, each one a short sentence under its icon (one column on phones). */
export const TextSteps = ({ steps, label }) => (
  <ol className={cn(c.steps, c.strip)} aria-label={label}>
    {steps.map((step, index) => (
      <li key={index} className={c.step}>
        <span className={c.stepBody}>
          <span className={c.stepIcon}>
            <Icon name={step.icon} size={21} strokeWidth={1.9} />
            <span className={c.stepNum}>{index + 1}</span>
          </span>
          <span className={x.stepLine}>{step.text}</span>
        </span>
      </li>
    ))}
  </ol>
);

/** A green check in a circle and a sentence, in its own card (After you unlock). */
export const CheckCards = ({ items }) => (
  <ul className={x.checkCards}>
    {items.map((item, index) => (
      <li key={index}>
        <span className={x.checkMark}><Icon name="Check" size={12} strokeWidth={2.6} /></span>
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

/** A panel opened by a small uppercase label (On the pipeline, In the list). */
export const LabelledPanel = ({ icon, label, children }) => (
  <Panel small>
    <div className={x.panelLabel}>
      <Icon name={icon} size={14} />
      <span>{label}</span>
    </div>
    {children}
  </Panel>
);

// ===== Credits =====

const FREE = [
  { icon: 'Search', text: 'Searching' },
  { icon: 'Filter', text: 'Filtering' },
  { icon: 'Eye', text: 'Previewing CVs' },
  { icon: 'Bookmark', text: 'Bookmarking' },
];

const PAID = [
  { icon: 'LockOpen', text: 'Full profile' },
  { icon: 'Mail', text: 'Contact details' },
];

/** What is free and what costs a Credit. */
export const FreeOrCredit = () => (
  <div className={x.costs}>
    <div className={x.costCard}>
      <span className={x.costFree}>Free</span>
      {FREE.map((item) => (
        <span key={item.text} className={x.costItem}><Icon name={item.icon} size={15} strokeWidth={2} />{item.text}</span>
      ))}
    </div>
    <div className={cn(x.costCard, x.costCardInk)}>
      <span className={x.costCredit}><Icon name="Coins" size={13} strokeWidth={2.2} />1 Credit</span>
      {PAID.map((item) => (
        <span key={item.text} className={x.costItem}><Icon name={item.icon} size={15} strokeWidth={2} />{item.text}</span>
      ))}
    </div>
  </div>
);

// ===== Purchased =====

const STEPPER = [
  { label: 'New', state: 'done' },
  { label: 'Contacted', state: 'done' },
  { label: 'Interviewed', state: 'now' },
  { label: 'Hired', state: 'next' },
];

const StepDot = ({ state, num, small = false }) => (
  <span className={cn(x.stepDot, x[`dot_${state}`], small && x.stepDotSm)}>
    {state === 'done' && <Icon name="Check" size={small ? 12 : 14} strokeWidth={3.2} />}
    {state === 'now' && <span className={x.stepDotCore} />}
    {state === 'next' && num}
    {state === 'rejected' && <Icon name="X" size={11} strokeWidth={2.8} />}
  </span>
);

/** What the dots in Hire tracking mean. */
export const StepLegend = () => (
  <div className={x.legend}>
    <span><StepDot small state="done" />Done</span>
    <span><StepDot small state="now" />Current step</span>
    <span><StepDot small state="next" num={4} />Still ahead</span>
    <span><StepDot small state="rejected" />Rejected</span>
  </div>
);

/** Hire tracking opened on a card: three steps done, Reject and Move to. */
export const HireStepper = () => (
  <div className={x.stepper}>
    <div className={x.stepperTrack}>
      <span className={x.stepperLine} />
      <span className={x.stepperLineDone} />
      <div className={x.stepperSteps}>
        {STEPPER.map((step, index) => (
          <div key={step.label} className={cn(x.stepperStep, x[`step_${step.state}`])}>
            <StepDot state={step.state} num={index + 1} />
            <span>{step.label}</span>
          </div>
        ))}
      </div>
    </div>
    <div className={x.stepperFoot}>
      <span>Step 3 of 4</span>
      <span className={x.stepperBtns}>
        <span className={x.stepperReject}><Icon name="X" size={13} strokeWidth={2.6} />Reject</span>
        <span className={x.stepperMove}>Move to Hired<Icon name="ArrowRight" size={14} strokeWidth={2.4} /></span>
      </span>
    </div>
  </div>
);

const FEEDBACK = [
  { icon: 'Star', text: 'Your rating of the candidate' },
  { icon: 'CalendarDays', text: 'The hire date' },
  { icon: 'BriefcaseBusiness', text: 'The position' },
  { icon: 'Scale', text: 'Whether you honored the salary clause' },
  { icon: 'MessageSquare', text: 'Optional comments' },
];

/** What the Hiring feedback form asks. */
export const FeedbackList = () => <IconList items={FEEDBACK} />;

// ===== Team =====

const SEATS = [
  { size: '1–50 employees', seats: 3 },
  { size: '51–200 employees', seats: 5 },
  { size: '201–1000 employees', seats: 15 },
  { size: '1000+ employees', seats: null },
];

/** Team accounts by company size, a dot per account (the first is the owner). */
export const SeatsCard = () => (
  <Panel small>
    <div className={x.seatsHead}>
      <span className={x.seatsTitle}>
        <Tile icon="Users" tone="ink" />
        <b>Team accounts by company size</b>
      </span>
      <span className={x.seatsNote}>
        <Icon name="Info" size={14} />
        The owner and pending invitations count too.
      </span>
    </div>
    <div className={x.seats}>
      {SEATS.map((row) => (
        <div key={row.size} className={cn(x.seat, !row.seats && x.seatOpen)}>
          <span className={x.seatSize}><Icon name="Building2" size={14} />{row.size}</span>
          <span className={x.seatCount}>
            {row.seats ? (
              <>
                <b>{row.seats}</b>
                <span className={x.dots} aria-hidden="true">
                  {Array.from({ length: row.seats }, (_, i) => <span key={i} className={i === 0 ? x.dotOwner : undefined} />)}
                </span>
              </>
            ) : (
              <>
                <b className={x.seatAll}>Unlimited</b>
                <Icon name="Infinity" size={22} className={x.seatInfinity} />
              </>
            )}
          </span>
        </div>
      ))}
    </div>
  </Panel>
);

// ===== Reputation =====

/** A small card: an ink tile and a title, then the text (Who can rate you). */
const InkHead = ({ icon, children }) => (
  <span className={x.inkHead}>
    <Tile icon={icon} tone="ink" />
    <b>{children}</b>
  </span>
);

/** Unlock → 30 days → they can rate you (or at once when hired). */
export const RatingWindow = () => (
  <div className={x.rateCard}>
    <InkHead icon="UserStar">Who can rate you</InkHead>
    <span className={x.rateText}>
      Every candidate you unlock, from <b>30 days after the unlock</b>, or at once when you mark them <b>Hired</b>.
      The bell tells you the date when you unlock them, and reminds you a week before if they are still New.
    </span>
    <div className={x.window}>
      <div className={c.tlTrack}>
        <div className={c.tlNode}>
          <span className={c.tlDot} />
          <span className={c.tlText}><b>Unlock</b><span>The bell tells you the date</span></span>
        </div>
        <div className={c.tlLink}>
          <span className={c.tlLine} />
          <span className={c.tlLabel}>30 days</span>
        </div>
        <div className={c.tlNode}>
          <span className={cn(c.tlDot, c.tlDotGold)} />
          <span className={c.tlText}><b>They can rate you</b><span>or at once when marked Hired</span></span>
        </div>
      </div>
    </div>
  </div>
);

// What a review rates (backend review-rules.ts); the stars are only an example.
const RATING_CATEGORIES = [
  { name: 'Hiring process', text: 'Speed, clarity, fairness', stars: 4 },
  { name: 'Communication', text: 'Feedback and tone', stars: 5 },
  { name: 'Work culture', text: 'Team, values, atmosphere, as they saw them', stars: 4 },
  { name: 'Benefits', text: 'Anything on top of the salary; only if you told them about it', stars: 3 },
];

export const WhatTheyRate = () => (
  <div className={c.rateCard}>
    <div className={cn(c.rateHead, x.rateHead)}>
      <Tile icon="Star" tone="ink" />
      <b>What they rate</b>
    </div>
    {RATING_CATEGORIES.map((cat) => (
      <div key={cat.name} className={c.rateRow}>
        <span className={c.rateName}>
          <b>{cat.name}</b>
          <span>{cat.text}</span>
        </span>
        <Stars value={cat.stars} />
      </div>
    ))}
    <div className={c.rateFoot}>
      Plus whether they’d recommend you, and an optional comment. A review from someone you hired is marked Hired.
    </div>
  </div>
);

export const SalaryCap = () => (
  <div className={c.capCard}>
    <span className={c.goldTile}><Icon name="ShieldCheck" size={22} /></span>
    <div className={c.capText}>
      <b>The salary rule has teeth</b>
      <span>
        They’re asked whether the salary minimum from their profile was honored. If it wasn’t, their overall rating is
        capped at 3, no matter how perfect everything else was.
      </span>
    </div>
    <div className={c.capBox}>
      <span className={c.miniLabel}>Overall</span>
      <Stars value={3} size={20} />
      <span className={c.capNote}>3 at most</span>
    </div>
  </div>
);

const REPUTATION_TAB = [
  { icon: 'Star', text: 'Your overall score' },
  { icon: 'ChartColumn', text: 'The star breakdown' },
  { icon: 'Layers2', text: 'Your average per category' },
  { icon: 'Handshake', text: 'How many candidates recommend you' },
  { icon: 'MessageSquareText', text: <>Every comment, with <b>Reply</b> and <b>Report</b> under each</> },
];

/** What the Reputation tab shows. */
export const ReputationList = () => <IconList items={REPUTATION_TAB} />;
