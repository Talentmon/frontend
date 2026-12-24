import Icon from 'components/AppIcon';
import { cn } from 'utils/cn';
import { CellBody, HeadTitle, Panel, PanelTop, Tile } from 'pages/company/help/HelpPanels';
import { Stars } from './CandidateHelpParts';
import c from './styles/candidateHelp.module.scss';

// Help → My ratings: the drawings that explain the rating rules (CandHelp3 mockup).
// They only illustrate: nothing in them can be clicked.

/** Unlock → 30 days → you can rate → 6 months → the window closes; Coming up / To rate under it. */
export const RatingWindow = () => (
  <Panel>
    <div className={cn(c.timeline, c.tlTrack)}>
      <div className={c.tlNode}>
        <span className={c.tlDot} />
        <span className={c.tlText}><b>Unlock</b><span>Shows up in My ratings</span></span>
      </div>
      <div className={c.tlLink}>
        <span className={c.tlLine} />
        <span className={c.tlLabel}>30 days</span>
      </div>
      <div className={c.tlNode}>
        <span className={cn(c.tlDot, c.tlDotGold)} />
        <span className={c.tlText}><b>You can rate</b><span>or at once if it marks you hired</span></span>
      </div>
      <div className={c.tlLink}>
        <span className={cn(c.tlLine, c.tlLineGold)} />
        <span className={cn(c.tlLabel, c.tlLabelGold)}>6 months</span>
      </div>
      <div className={c.tlNode}>
        <span className={c.tlDot} />
        <span className={c.tlText}><b>Window closes</b><span>Six months to rate</span></span>
      </div>
    </div>
    <div className={c.tlLegend}>
      <div className={c.tlKey}>
        <Tile icon="Calendar" />
        <b>Coming up</b>
        <span>shows the date for each company</span>
      </div>
      <div className={c.tlKey}>
        <Tile icon="Star" />
        <b>To rate</b>
        <span>the ones you can rate now</span>
      </div>
    </div>
  </Panel>
);

// What a review rates (backend review-rules.ts); the stars are only an example.
const RATING_CATEGORIES = [
  { name: 'Hiring process', text: 'Speed, clarity and fairness', stars: 4 },
  { name: 'Communication', text: 'Feedback and tone', stars: 5 },
  { name: 'Work culture', text: 'Team, values and atmosphere, as you saw them', stars: 4 },
  { name: 'Benefits', text: 'On top of the salary; skip it if they never told you', stars: 3 },
];

/** The rating form in three parts: did they contact you, what you rate, was your minimum honored. */
export const RatingForm = () => (
  <Panel>
    <PanelTop><HeadTitle icon="FileText">The rating form</HeadTitle></PanelTop>

    <div className={c.formRow}>
      <div className={c.formText}>
        <CellBody
          icon="Phone"
          title="Did they contact you?"
          text={
            <>
              The form asks first. If they didn’t, choose <b>Not contacted</b>: nothing is published, and you can still
              rate them later if they get in touch.
            </>
          }
        />
      </div>
      <span className={c.askChoices} aria-hidden="true">
        <span className={cn(c.askChoice, c.askChoiceOn)}>Yes</span>
        <span className={c.askChoice}>Not contacted</span>
      </span>
    </div>

    <div className={cn(c.formRow, c.formRowStack)}>
      <CellBody
        icon="Star"
        title="What you rate"
        text={
          <span className={c.catGrid}>
            {RATING_CATEGORIES.map((cat) => (
              <span key={cat.name} className={c.cat}>
                <span className={c.rateName}>
                  <b>{cat.name}</b>
                  <span>{cat.text}</span>
                </span>
                <Stars value={cat.stars} />
              </span>
            ))}
          </span>
        }
        extra={
          <span className={c.formNote}>
            <Icon name="Heart" size={16} />
            Plus whether you’d recommend them, and a comment if you like.
          </span>
        }
      />
    </div>

    <div className={cn(c.formRow, c.formRowCream)}>
      <div className={c.formText}>
        <CellBody
          icon="ShieldCheck"
          tone="white"
          title="Was your minimum honored?"
          text="If the company offered you less than your salary minimum, its overall rating from you can’t go above 3, however good the rest was."
        />
      </div>
      <div className={c.capBox}>
        <span className={c.miniLabel}>Overall</span>
        <Stars value={3} size={20} />
        <span className={c.capNote}>3 at most</span>
      </div>
    </div>
  </Panel>
);

/** The chips under "Changing your review": 48 hours free → then once a year. */
export const ChangeWindow = () => (
  <span className={c.changeChips}>
    <span className={c.chipGreen}>48 hours · free</span>
    <Icon name="ArrowRight" size={13} />
    <span className={c.chipGrey}>Then once a year</span>
  </span>
);

const USEFUL = [
  { icon: 'Clock', text: 'how fast they answered,' },
  { icon: 'MessageSquare', text: 'how the interviews went,' },
  { icon: 'Coins', text: 'what they offered.' },
];

export const UsefulReview = () => (
  <div className={c.useful}>
    <div className={c.usefulHead}>
      <span className={cn(c.goldTile, c.goldTileSm)}><Icon name="Lightbulb" size={21} /></span>
      <span className={c.usefulTitle}>
        <b>A useful review</b>
        <span>Say what happened:</span>
      </span>
    </div>
    <div className={c.usefulGrid}>
      {USEFUL.map((item) => (
        <div key={item.text} className={c.usefulItem}>
          <span className={c.usefulIcon}><Icon name={item.icon} size={15} /></span>
          {item.text}
        </div>
      ))}
    </div>
    <div className={c.usefulFoot}>
      <Icon name="Users" size={16} strokeWidth={1.9} />
      Other candidates read it before they reply to that company.
    </div>
  </div>
);
