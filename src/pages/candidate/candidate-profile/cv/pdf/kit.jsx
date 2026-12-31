import { Children, createContext, useContext } from 'react';
import { Circle, Ellipse, G, Line, Link, Path, Polygon, Polyline, Rect, Svg, Text, View } from '@react-pdf/renderer';
import * as LucideIcons from 'lucide-react';
import { breakLines } from './lines';
import { clean, richBlocks } from './richText';

// What the CV's PDF is drawn with. The sizes are cv.module.scss's, turned into a PDF's points:
// an A4 page is 794 screen px wide, as the CV in the company's drawer is.
const POINT = 595.28 / 794;
const ZOOM = 788 / 976; // the drawer's CvSheet `fit` over the design's width

/** A text size: the screen px the drawer shows it at (t() in cv.module.scss). */
export const t = (px) => px * POINT;
/** Everything else (room, icons, corners): the design's px, which the drawer shrinks. */
export const d = (px) => px * ZOOM * POINT;

export const PAGE = { width: 595.28, height: 841.89 };
// The paper card's own room on the screen: 36 on top, 40 at the sides, and its 1px edge.
export const MARGIN = { top: d(37), side: d(41), bottom: d(37) };
export const CONTENT = PAGE.width - 2 * MARGIN.side;
export const CONTENT_HEIGHT = PAGE.height - MARGIN.top - MARGIN.bottom;
/** The hairlines: 1px on the screen. */
export const LINE = 0.7;

export const C = {
  ink: '#0b1a2c',
  text: '#2b3541',
  slate: '#5b6573',
  slate2: '#6b7482',
  muted: '#8693a0',
  line: '#e4e7ea',
  lineSoft: '#eef0f3',
  chip: '#f1f3f6',
  chipText: '#3d4652',
  box: '#f8f9fa',
  gold: '#f0ae2e',
  goldSoft: '#fdf3e1',
  goldBd: '#f3e1b8',
  goldText: '#9a6410',
  goldLabel: '#b08a4a',
  goldCell: '#fef7ea', // the salary cell's gradient, as one colour
  sep: '#c5ccd6',
  bullet: '#a3adb8',
};

/** The font families this CV needs (fonts.js). */
export const Fonts = createContext({ sans: ['Inter'], mono: ['Mono'] });

// Where a font's letters sit: a line of the CV on the screen has them in its middle, a PDF's
// at its top. Every text moves down by the difference.
const NATURAL = { sans: 1.21, mono: 1.32 };

/**
 * A text: `size` in screen px, `lh` its line height as in cv.module.scss. `style` is for its
 * place among others. The box around it is needed: in a row that wraps, a text moved down on
 * its own goes back up.
 */
export const T = ({ size, lh = 1.3, weight = 400, color = C.ink, mono = false, track = 0, style, children }) => {
  const fonts = useContext(Fonts);
  const fontSize = t(size);
  return (
    <View style={style}>
      <Text
        style={{
          fontFamily: mono ? fonts.mono : fonts.sans,
          fontSize,
          lineHeight: lh,
          fontWeight: weight,
          letterSpacing: fontSize * track,
          fontFeatureSettings: mono ? undefined : ['tnum'],
          color,
          position: 'relative',
          top: ((lh - NATURAL[mono ? 'mono' : 'sans']) * fontSize) / 2,
        }}
      >
        {typeof children === 'string' ? clean(children) : children}
      </Text>
    </View>
  );
};

/** For a smaller text beside a bigger one, in a row that centres them: both stand on one line. */
export const onLineWith = (bigger, smaller) => ({ paddingTop: 0.728 * t(bigger - smaller) });

/** A dashed line across the page. A border's own dashes come out as dots at this width. */
export const Dashes = ({ color = C.line, dash, gap }) => (
  <Svg viewBox={`0 0 ${CONTENT} ${LINE}`} style={{ width: CONTENT, height: LINE }}>
    <Line x1={0} y1={LINE / 2} x2={CONTENT} y2={LINE / 2} stroke={color} strokeWidth={LINE} strokeDasharray={`${dash} ${gap}`} />
  </Svg>
);

/** Side by side, wrapping to the next line. */
export const Row = ({ gap = 0, rowGap = gap, align = 'center', wrap = true, style, children }) => (
  <View style={{ flexDirection: 'row', flexWrap: wrap ? 'wrap' : 'nowrap', alignItems: align, columnGap: gap, rowGap, minWidth: 0, ...style }}>{children}</View>
);

// ---------- Icons: the CV's own drawings (Glyph in CvParts) and lucide's, from their SVG ----------
const SHAPES = { path: Path, circle: Circle, rect: Rect, line: Line, polyline: Polyline, polygon: Polygon, ellipse: Ellipse, g: G };

const shapes = (nodes, paint) =>
  Children.toArray(nodes).map((node, i) => {
    const Shape = SHAPES[node?.type];
    if (!Shape) return null;
    const { children, fill, stroke, strokeWidth, ...rest } = node.props;
    const ink = (value, or) => (value === undefined ? or : value === 'currentColor' ? paint.color : value);
    return (
      <Shape
        key={i}
        {...rest}
        fill={ink(fill, 'none')}
        stroke={ink(stroke, paint.color)}
        strokeWidth={strokeWidth ?? paint.width}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children ? shapes(children, paint) : undefined}
      </Shape>
    );
  });

/** One of the CV's icons: `glyph` from CvParts, `size` in points. */
export const Icon = ({ glyph, size, color = C.muted }) => {
  const { width = 1.9, stroke, children } = glyph().props;
  return (
    <Svg viewBox="0 0 24 24" style={{ width: size, height: size, flexShrink: 0 }}>
      {shapes(children, { color: stroke && stroke !== 'currentColor' ? stroke : color, width })}
    </Svg>
  );
};

/** An icon by its lucide name (an interest's), or nothing when there's none by that name. */
export const NamedIcon = ({ name, size, color }) => {
  const nodes = LucideIcons[name]?.render?.({}, null)?.props?.icon?.node;
  if (!nodes) return null;
  return (
    <Svg viewBox="0 0 24 24" style={{ width: size, height: size }}>
      {nodes.map(([tag, { key, ...attrs }]) => {
        const Shape = SHAPES[tag];
        return Shape ? <Shape key={key} fill="none" {...attrs} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /> : null;
      })}
    </Svg>
  );
};

/** The link around `children`, or just them when there's no address. */
export const Out = ({ href, style, children }) =>
  href ? (
    <Link src={href} style={{ textDecoration: 'none', ...style }}>
      {children}
    </Link>
  ) : (
    <View style={style}>{children}</View>
  );

// ---------- Rich text (richText.js) ----------

const Run = ({ run }) => {
  const style = {
    fontWeight: run.bold ? 700 : undefined,
    fontStyle: run.italic ? 'italic' : undefined,
    color: run.href ? C.goldText : run.bold ? C.ink : undefined,
    textDecoration: run.href || run.underline ? 'underline' : undefined,
    textDecorationColor: run.href ? C.goldBd : undefined,
  };
  const shown = Object.fromEntries(Object.entries(style).filter(([, value]) => value !== undefined));
  return run.href ? (
    <Link src={run.href} style={{ textDecoration: 'none', ...shown }}>
      {run.text}
    </Link>
  ) : (
    <Text style={shown}>{run.text}</Text>
  );
};

/** The room above a block of rich text that follows another, in its own text's em. */
const roomAbove = (block, first, em) => {
  if (first || block.plain) return 0;
  if (block.kind === 'item' && !block.first) return block.ordered ? 0 : 0.41;
  return em;
};

/** How far a list's texts stand from the left, in points. */
const indentOf = (block, fontSize) => (block.kind === 'item' ? (block.ordered ? 1.3 : 1.1) * fontSize * (block.level + 1) : 0);

/** The rich text as blocks for a column `width` points wide, their lines cut (lines.js). */
export const richOf = (html, { size }, width) =>
  richBlocks(html).map((block) => ({ ...block, runs: breakLines(block.runs, width - indentOf(block, t(size)), t(size)) }));

/** One block of rich text: a paragraph, or a list item with its dot or number. `em` is the room between two blocks. */
export const RichBlock = ({ block, first, size, lh, color = C.text, em = 0 }) => {
  const fontSize = t(size);
  const top = roomAbove(block, first, em) * fontSize;
  const text = (
    <T size={size} lh={lh} color={color}>
      {block.runs.map((run, i) => (
        <Run key={i} run={run} />
      ))}
    </T>
  );
  if (block.kind === 'text') return <View style={{ marginTop: top }}>{text}</View>;
  const inner = indentOf(block, fontSize);
  const left = (inner * block.level) / (block.level + 1);
  return (
    <View style={{ marginTop: top, paddingLeft: inner, position: 'relative' }}>
      {block.marker === '•' && (
        <View
          style={{
            position: 'absolute',
            left: left + d(2),
            top: (lh * fontSize) / 2 - d(2.5),
            width: d(5),
            height: d(5),
            borderRadius: d(2.5),
            backgroundColor: C.bullet,
          }}
        />
      )}
      {block.ordered && block.marker !== '' && (
        <View style={{ position: 'absolute', left, top: 0 }}>
          <T size={size} lh={lh} color={color}>
            {block.marker}
          </T>
        </View>
      )}
      {text}
    </View>
  );
};

/** How many points tall blocks of rich text are together, about. */
export const richHeight = (blocks, { size, lh }) => {
  const lines = (block) => block.runs.reduce((n, run) => n + run.text.split('\n').length - 1, 1);
  return blocks.reduce((sum, block) => sum + (lines(block) * lh + 0.41) * t(size), 0);
};
