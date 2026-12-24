import Icon from 'components/AppIcon';
import { cn } from 'utils/cn';
import p from './styles/helpPanels.module.scss';

// The bordered panels both Help guides are built from (the CandHelp and CoHelp mockups):
// icon tiles, cells split by thin lines, text beside a screenshot or a cream drawing.

const TILE_ICON = { 30: 15, 34: 16, 36: 17, 40: 19 };

/** An icon in a rounded square. `tone`: gold, ink, green, grey, white (on cream) or night (on ink). `size`: 30, 34, 36 or 40. */
export const Tile = ({ icon, tone = 'gold', size = 34 }) => (
  <span className={cn(p.tile, p[`t${size}`], tone !== 'gold' && p[`t${tone[0].toUpperCase()}${tone.slice(1)}`])}>
    <Icon name={icon} size={TILE_ICON[size]} strokeWidth={tone === 'ink' ? 2 : 1.9} />
  </span>
);

/** A panel's title: a 40px tile and an h3. */
export const HeadTitle = ({ icon, tone, children }) => (
  <div className={p.headTitle}>
    <Tile icon={icon} tone={tone} size={40} />
    <h3>{children}</h3>
  </div>
);

/** A bordered panel. `small`: 18px corners instead of 20. */
export const Panel = ({ small = false, className, children }) => (
  <div className={cn(p.panel, small && p.panelSm, className)}>{children}</div>
);

/** What opens a panel: its title, text, a screenshot. `slim`: in line with the cells under it. `cream`: on a cream ground. */
export const PanelTop = ({ slim = false, cream = false, children }) => (
  <div className={cn(p.panelTop, slim && p.panelTopSlim, cream && p.panelTopCream)}>{children}</div>
);

/** A note at the foot of a panel: an icon beside the text. */
export const PanelNote = ({ icon, children }) => (
  <div className={p.panelNote}>
    <Icon name={icon} size={17} />
    <span>{children}</span>
  </div>
);

/** A cell's icon tile and title on one line, the text under both. `aside` goes at the end of the title's line, `extra` under the text. */
export const CellBody = ({ icon, title, text, tone, aside, extra }) => (
  <>
    <span className={cn(p.cellHead, aside && p.cellHeadWrap)}>
      <Tile icon={icon} tone={tone} />
      <b>{title}</b>
      {aside && <span className={p.cellAside}>{aside}</span>}
    </span>
    <span className={p.cellText}>{text}</span>
    {extra}
  </>
);

export const Cell = (props) => <div className={p.cell}><CellBody {...props} /></div>;

/**
 * Rows of cells split by thin lines, inside a panel. `rows`: arrays of Cell props.
 * `divided`: a line above the first row too. `compact`: tighter cells (a list of one per row).
 */
export const CellRows = ({ rows, divided = false, compact = false }) => (
  <div className={cn(divided && p.divided, compact && p.cellRowsCompact)}>
    {rows.map((row) => (
      <div key={row[0].title} className={p.cellRow} style={{ '--cols': row.length }}>
        {row.map((cell) => <Cell key={cell.title} {...cell} />)}
      </div>
    ))}
  </div>
);

/**
 * Cells one under another. `fill`: they share the height of the column they stand in
 * (a `bare` ShotPanel). `divided`: a line above the first one too.
 */
export const CellStack = ({ items, fill = false, divided = false }) => (
  <div className={cn(p.cellStack, fill && p.cellStackFill, divided && p.divided)}>
    {items.map((item) => <Cell key={item.title} {...item} />)}
  </div>
);

/**
 * A panel with text beside a screenshot's column (`width` px, `pad` px on its sides; it stacks
 * on narrow screens). `half`: the column is half the panel, `width` only caps it when stacked.
 * `figureFirst`: the screenshot on the left. `bare`: the text side has no padding (cells fill it).
 * `tall`: a long text beside a tall screenshot; it starts at the top and its last block sits at the bottom.
 * `foot` goes under both, across the panel.
 */
export const ShotPanel = ({ figure, width = 400, pad = 24, half = false, figureFirst = false, bare = false, tall = false, foot, children }) => (
  <Panel>
    <div
      className={cn(p.shotPanel, figureFirst && p.shotPanelFirst, half && p.shotPanelHalf, tall && p.shotPanelTall)}
      style={{ '--shot': `${width}px`, '--shot-pad': `${pad}px` }}
    >
      <div className={cn(p.shotPanelText, bare && p.shotPanelBare)}>{children}</div>
      <div className={p.shotPanelFig}>{figure}</div>
    </div>
    {foot}
  </Panel>
);

/** A panel with text beside a drawing on cream. `wide`: more room for the drawing. `even`: two halves. `roomy`: more air around it. */
export const CreamPanel = ({ drawing, wide = false, even = false, roomy = false, children }) => (
  <Panel>
    <div className={cn(p.creamSplit, wide && p.creamSplitWide, even && p.creamSplitEven)}>
      <div className={p.creamText}>{children}</div>
      <div className={cn(p.cream, roomy && p.creamRoomy)}>{drawing}</div>
    </div>
  </Panel>
);
