import Icon from 'components/AppIcon';
import { LEGAL_SUMMARIES } from 'pages/landing/legal/legalSummaries';
import { cn } from 'utils/cn';
import c from './styles/candidateHelp.module.scss';

// The guides' building blocks, per the CandHelp1-3 mockups (2026-12-23). The company /help
// (CoHelp1-4 mockups, the same look) uses them too, beside its own CompanyHelpParts.
// The screenshots (Figure), "On this page" (Toc) and the lightbox stay the shared ones
// from pages/company/help/HelpParts, as they were.

export const SectionHead = ({ num, eyebrow, icon, title, subtitle }) => (
  <header className={c.secHead}>
    <span className={c.secNum}>{num}</span>
    <div className={c.secText}>
      <span className={c.secEyebrow}>
        <Icon name={icon} size={13} />
        {eyebrow}
      </span>
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  </header>
);

/**
 * Icon tile and title on one line, the text under both. `columns`: 1, 2 or 3.
 * `plain`: no card frame (the statuses). `ink`: dark tiles and stronger titles (after you rate).
 * An item's `extra` goes under its text.
 */
export const Cards = ({ items, columns = 2, plain = false, ink = false }) => (
  <ul className={cn(c.cards, columns === 1 && c.cards1, columns === 3 && c.cards3, plain && c.cardsPlain, ink && c.cardsInk)}>
    {items.map((item) => (
      <li key={item.title} className={c.card}>
        <span className={c.cardHead}>
          <span className={c.tile}><Icon name={item.icon} size={ink ? 17 : 16} strokeWidth={ink ? 2 : 1.9} /></span>
          <b>{item.title}</b>
        </span>
        <span className={c.cardText}>{item.text}</span>
        {item.extra}
      </li>
    ))}
  </ul>
);

/** A tinted card: `tone` blue, grey, gold or green. */
export const Callout = ({ tone = 'grey', icon, title, children }) => (
  <div className={cn(c.callout, c[`tone${tone[0].toUpperCase()}${tone.slice(1)}`])}>
    <span className={c.cardHead}>
      <span className={c.tile}><Icon name={icon} size={16} strokeWidth={1.9} /></span>
      <b>{title}</b>
    </span>
    <div className={c.calloutText}>{children}</div>
  </div>
);

/** Where to click, e.g. "My CV → Your status". */
export const Path = ({ children }) => (
  <span className={c.path}>
    <Icon name="Route" size={14} />
    {children}
  </span>
);

export const Bullets = ({ children }) => <ul className={c.bullets}>{children}</ul>;

export const Checks = ({ items }) => (
  <ul className={c.checks}>
    {items.map((text) => (
      <li key={text}>
        <span className={c.checkMark}><Icon name="Check" size={12} strokeWidth={2.6} /></span>
        <span>{text}</span>
      </li>
    ))}
  </ul>
);

/**
 * Numbered steps in a row, joined by a dashed line (one column on phones).
 * `flow`: the big card under the hero; its steps jump to their section (`onPick(target)`).
 */
export const StepRow = ({ steps, flow = false, onPick, label }) => (
  <ol className={cn(c.steps, flow ? c.flow : c.strip)} aria-label={label}>
    {steps.map((step, index) => {
      const body = (
        <>
          <span className={c.stepIcon}>
            <Icon name={step.icon} size={flow ? 22 : 21} strokeWidth={1.9} />
            <span className={c.stepNum}>{index + 1}</span>
          </span>
          <span className={c.stepText}>
            <b>{step.title}</b>
            <span>{step.text}</span>
          </span>
        </>
      );
      return (
        <li key={step.title} className={c.step}>
          {onPick ? (
            <button type="button" className={c.stepBody} onClick={() => onPick(step.target)}>{body}</button>
          ) : (
            <span className={c.stepBody}>{body}</span>
          )}
        </li>
      );
    })}
  </ol>
);

/**
 * Numbered steps in a row, each one a short sentence under its icon (one column on phones).
 * `bare`: no frame of its own, inside a panel.
 */
export const TextSteps = ({ steps, label, bare = false }) => (
  <ol className={cn(c.steps, c.strip, bare && c.stripBare)} aria-label={label}>
    {steps.map((step, index) => (
      <li key={index} className={c.step}>
        <span className={c.stepBody}>
          <span className={c.stepIcon}>
            <Icon name={step.icon} size={21} strokeWidth={1.9} />
            <span className={c.stepNum}>{index + 1}</span>
          </span>
          <span className={c.stepLine}>{step.text}</span>
        </span>
      </li>
    ))}
  </ol>
);

/** A screenshot's column in a split: 376 wide beside text (`half`: half the row), centred when the split stacks. */
export const ShotCol = ({ half = false, children }) => (
  <div className={half ? c.shotHalf : c.shotAside}>{children}</div>
);

const STAR = 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z';

export const Stars = ({ value, size = 15 }) => (
  <span className={c.stars} role="img" aria-label={`${value} of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={n <= value ? c.starOn : c.starOff}>
        <path d={STAR} fill="currentColor" />
      </svg>
    ))}
  </span>
);

/** The legal pages as cards; each opens in a new tab. `docs`: keys of LEGAL_SUMMARIES, one card per column. */
export const LegalCards = ({ docs }) => (
  <div className={cn(c.legalGrid, docs.length === 3 && c.legalGrid3)}>
    {docs.map((key) => {
      const doc = LEGAL_SUMMARIES[key];
      return (
        <a key={key} className={c.legalCard} href={doc.href} target="_blank" rel="noopener noreferrer">
          <span className={c.legalHead}>
            <span className={c.legalIcon}><Icon name={doc.icon} size={18} strokeWidth={1.9} /></span>
            <b>{doc.title}</b>
            <span className={c.legalArrow}><Icon name="ArrowUpRight" size={15} /></span>
          </span>
          <span className={c.legalText}>{doc.text}</span>
        </a>
      );
    })}
  </div>
);
