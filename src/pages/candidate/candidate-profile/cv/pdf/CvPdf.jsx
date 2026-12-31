import { Document, Page, Text, View, pdf } from '@react-pdf/renderer';
import { LEVELS, LEVEL_NOTES } from 'utils/languages';
import { interestColor } from '../../edit/data';
import { Glyph, bare, webUrl } from '../CvParts';
import { familiesFor, loadFonts } from './fonts';
import { C, CONTENT, CONTENT_HEIGHT, Dashes, Fonts, Icon, LINE, MARGIN, NamedIcon, Out, RichBlock, Row, T, d, onLineWith, richHeight, richOf, t } from './kit';
import { breakLines } from './lines';
import { clean } from './richText';

// The unlocked CV as a PDF: the drawer's CV (CvParts, CvSections, cv.module.scss) drawn for A4
// pages. Same sections in the candidate's order, same texts, sizes and colours; a section added
// to CvSections has to be added here too. What a page can't hold as the screen does (user,
// 2026-12-31): no photo or initials, no paper card with its shadow, one colour for a gradient.
//
// The CV is a flat list of blocks, one under another, so that a page never ends in the middle
// of one: a section's name with its first entry, then each entry. An entry longer than KEEP
// gives a block for each paragraph and list item instead, so it can go on to the next page.
// A block is { node, keep, after }: `after` is the room under it, `keep` holds it in one piece.

const KEEP = CONTENT_HEIGHT * 0.55;

const shown = (entries) => (entries || []).filter((e) => e.visible !== false);
const range = (start, end) => [start, end].filter(Boolean).join(' – ');
const some = (list) => (list || []).filter(Boolean);

// ---------- Small parts ----------

const Pill = ({ size = 11, height = 1.82, side = 0.73, bg, border, color, children }) => (
  <View
    style={{
      height: t(size) * height,
      paddingHorizontal: t(size) * side,
      borderRadius: (t(size) * height) / 2,
      backgroundColor: bg,
      border: `${LINE} solid ${border}`,
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <T size={size} lh={1.12} weight={700} color={color}>
      {children}
    </T>
  </View>
);
const GreyPill = ({ children }) => (
  <Pill bg={C.chip} border={C.line} color={C.slate}>
    {children}
  </Pill>
);
const GoldPill = ({ children }) => (
  <Pill bg={C.goldSoft} border={C.goldBd} color={C.goldText}>
    {children}
  </Pill>
);

const Tags = ({ tags, top = 0 }) =>
  tags?.length > 0 && (
    <Row gap={d(6)} style={{ marginTop: top, flexShrink: 1 }}>
      {tags.map((tag, i) => (
        <View
          key={i}
          style={{
            minHeight: t(12.16) * 2.08,
            paddingHorizontal: t(12.16) * 0.8,
            borderRadius: d(8),
            backgroundColor: C.chip,
            border: `${LINE} solid ${C.line}`,
            justifyContent: 'center',
          }}
        >
          <T size={12.16} lh={1.12} weight={500} color={C.chipText}>
            {tag}
          </T>
        </View>
      ))}
    </Row>
  );

/**
 * The parts given, a grey dot between: "Org · Level · 2024". A part is a text or its own node.
 * It takes the room that's left: in a row just as wide as its parts, the last would wrap.
 */
const Dotted = ({ parts, size, lh, color = C.slate, rowGap = 0, style }) => {
  const list = parts.filter(Boolean);
  if (!list.length) return null;
  return (
    <Row gap={d(6)} rowGap={rowGap} style={{ flexGrow: 1, flexShrink: 1, ...style }}>
      {list.flatMap((part, i) => [
        i > 0 && (
          <T key={`dot-${i}`} size={size} lh={lh} color={C.sep}>
            ·
          </T>
        ),
        typeof part === 'string' ? (
          <T key={i} size={size} lh={lh} color={color} style={{ flexShrink: 1 }}>
            {part}
          </T>
        ) : (
          <View key={i} style={{ flexShrink: 1 }}>
            {part}
          </View>
        ),
      ])}
    </Row>
  );
};

const SUB = { size: 14.4, lh: 1.333 };
const Sub = ({ parts }) => <Dotted parts={parts} {...SUB} rowGap={d(4)} />;

/** A part of a sub-line with its small grey icon: a publisher, a place, an address. */
const withIcon = (glyph, text) =>
  text && (
    <Row gap={t(14.4) * 0.44} wrap={false}>
      <Icon glyph={glyph} size={t(14.4) * 1.04} />
      <T {...SUB} color={C.slate} style={{ flexShrink: 1 }}>
        {text}
      </T>
    </Row>
  );

/** "ID AWS-DVA-58213 ↗", or the label when there's no ID. */
const IdLink = ({ id, url, label }) => {
  const href = webUrl(url);
  if (!id && !href) return null;
  return (
    <Out href={href} style={{ flexDirection: 'row', alignItems: 'center', gap: d(5), flexShrink: 0 }}>
      <T size={12.4} lh={1.22} mono color={C.slate}>
        {id ? `ID ${id}` : label}
      </T>
      {href && <Icon glyph={Glyph.external} size={d(12)} color={C.goldText} />}
    </Out>
  );
};

/** How many points wide it is: every letter of a mono font takes 0.6 of its size. */
const idLinkWidth = ({ id, url, label }) => clean(id ? `ID ${id}` : label).length * 0.6 * t(12.4) + (webUrl(url) ? d(5 + 12) : 0);

const Mono = ({ children, ...rest }) => (
  <T mono track={0.08} {...rest}>
    {clean(children).toUpperCase()}
  </T>
);

/** A section's name with the line after it. The letters stay close enough to read as words. */
const SectionTitle = ({ title, room }) => (
  <Row gap={d(12)} wrap={false} style={{ marginBottom: d(room) }}>
    <Mono size={11.84} lh={1.286} weight={600} style={{ flexShrink: 1 }}>
      {title}
    </Mono>
    <View style={{ flexGrow: 1, flexBasis: d(24), height: LINE, backgroundColor: C.line }} />
  </Row>
);

// ---------- Entries ----------

const DESC = { size: 14.4, lh: 1.517 };
const EDU = { size: 13.44, lh: 1.46 };
const PROJECT_NOTE = { size: 13.76, lh: 1.5 };
const TITLE_LH = 21.2; // a title's line in screen px, shared with its date

/** A title with its pills, the date at the right, the line under it. */
const Head = ({ title, now, pills, when, sub }) => (
  <Row gap={d(16)} wrap={false} align="flex-start" style={{ justifyContent: 'space-between' }}>
    <View style={{ flex: 1, gap: d(4) }}>
      <Row gap={d(8)} rowGap={d(4)}>
        {typeof title === 'string' ? (
          <T size={16.64} lh={TITLE_LH / 16.64} weight={800} style={{ flexShrink: 1 }}>
            {title}
          </T>
        ) : (
          title
        )}
        {pills}
        {now && (
          <Pill bg="#f1faf5" border="#cdebdc" color="#1c6b45">
            Current
          </Pill>
        )}
      </Row>
      {sub}
    </View>
    {!!when && (
      <T size={12.48} lh={TITLE_LH / 12.48} weight={500} mono color={C.slate2} style={{ flexShrink: 0 }}>
        {when}
      </T>
    )}
  </Row>
);

/**
 * An entry as pieces, each a part that stays whole: its head, its rich texts block by block,
 * then what `rest` adds (tags, a box). In one block when it's short enough, else one for each.
 */
function entryPieces({ head, texts = [], rest = [], width = CONTENT, style = DESC }) {
  const pieces = [{ node: head, height: 50, top: 0 }];
  texts.forEach((html) => {
    richOf(html, style, width).forEach((block, i) =>
      pieces.push({
        node: <RichBlock block={block} first={i === 0} {...style} />,
        height: richHeight([block], style),
        top: i === 0 ? d(10) : 0,
      }),
    );
  });
  rest.filter(Boolean).forEach((node) => pieces.push({ node, height: node.props.about || 40, top: d(10) }));
  return pieces;
}

const Pieces = ({ pieces }) =>
  pieces.map((piece, i) => (
    <View key={i} style={{ marginTop: piece.top }}>
      {piece.node}
    </View>
  ));

/** The entry's pieces as blocks. `Frame` draws what's around each (the timeline, a dashed line). */
function entryBlocks(pieces, Frame, after) {
  const height = pieces.reduce((sum, piece) => sum + piece.height, 0);
  // The head never stays alone at the bottom of a page: the first text goes with it.
  const groups = height <= KEEP ? [pieces] : [pieces.slice(0, 2), ...pieces.slice(2).map((piece) => [piece])];
  return groups.map((group, i) => {
    const last = i === groups.length - 1;
    const tall = group.reduce((sum, piece) => sum + piece.height, 0) > KEEP;
    return {
      node: (
        <Frame first={i === 0} last={last}>
          <Pieces pieces={group} />
        </Frame>
      ),
      keep: !tall,
      after: last ? after : 0,
    };
  });
}

/** Experience: the line and its dots. `now` is the current job (a gold dot). */
function timelineBlocks(entries, piecesOf) {
  const axis = d(7);
  const mid = t(TITLE_LH) / 2;
  return entries.flatMap((e, n) => {
    const newest = n === 0;
    const oldest = n === entries.length - 1;
    const now = e.end === 'Present';
    const Frame = ({ first, last, children }) => (
      <View style={{ position: 'relative', paddingLeft: d(30), paddingBottom: last && !oldest ? d(26) : 0 }}>
        <View
          style={{ position: 'absolute', left: axis - d(1), width: d(2), top: newest && first ? mid : 0, bottom: oldest && last ? d(6) : 0, backgroundColor: C.lineSoft }}
        />
        {first && now && (
          <View style={{ position: 'absolute', left: axis - d(10), top: mid - d(10), width: d(20), height: d(20), borderRadius: d(10), backgroundColor: C.goldSoft }} />
        )}
        {first && (
          <View
            style={{
              position: 'absolute',
              left: axis - d(now ? 6 : 5),
              top: mid - d(now ? 6 : 5),
              width: d(now ? 12 : 10),
              height: d(now ? 12 : 10),
              borderRadius: d(now ? 6 : 5),
              ...(now ? { backgroundColor: C.gold } : { backgroundColor: '#ffffff', border: `${d(2)} solid ${C.sep}` }),
            }}
          />
        )}
        {children}
      </View>
    );
    return entryBlocks(piecesOf(e), Frame, 0);
  });
}

/** Projects, publications, websites, the candidate's own sections: a dashed line between two. */
function stackBlocks(entries, piecesOf) {
  return entries.flatMap((e, n) => {
    const more = n < entries.length - 1;
    const Frame = ({ last, children }) => (
      <View>
        {children}
        {last && more && (
          <View style={{ marginTop: d(22) }}>
            <Dashes dash={t(3)} gap={t(3)} />
          </View>
        )}
      </View>
    );
    return entryBlocks(piecesOf(e), Frame, more ? d(22) : 0);
  });
}

const NOTE = { size: 12.8, lh: 1.36 };

/** Certificates, courses, awards: a gold icon, the name and what's known about it. */
function rowBlocks(entries, glyph, rowOf) {
  return entries.map((e, n) => {
    const { name, meta, link, html, skills, top = true } = rowOf(e);
    const end = link && (link.id || webUrl(link.url)) ? <IdLink {...link} /> : null;
    const width = CONTENT - d(30 + 12) - (end ? idLinkWidth(link) + d(12) : 0);
    const desc = richOf(html, NOTE, width);
    return {
      keep: richHeight(desc, NOTE) < KEEP,
      after: 0,
      node: (
        <Row gap={d(12)} wrap={false} align={top ? 'flex-start' : 'center'} style={{ position: 'relative', paddingTop: d(n ? 11 : 10), paddingBottom: d(10) }}>
          {n > 0 && (
            <View style={{ position: 'absolute', top: 0, left: 0 }}>
              <Dashes color="#dde1e6" dash={d(5)} gap={d(4)} />
            </View>
          )}
          <IconBox size={30} radius={9} bg={C.goldSoft} border={C.goldBd} style={{ marginTop: top ? d(1) : 0 }}>
            <Icon glyph={glyph} size={d(15)} color={C.goldText} />
          </IconBox>
          <View style={{ flex: 1, gap: d(2) }}>
            <Row gap={d(8)} rowGap={d(2)}>
              <T size={14.72} lh={1.357} weight={700} style={{ flexShrink: 1 }}>
                {name}
              </T>
              <Dotted parts={meta} size={13.44} lh={1.36} color={C.slate2} style={onLineWith(14.72, 13.44)} />
            </Row>
            {desc.length > 0 && (
              <View>
                {desc.map((block, i) => (
                  <RichBlock key={i} block={block} first={i === 0} {...NOTE} color={C.slate} />
                ))}
              </View>
            )}
            {skills?.length > 0 && (
              <T {...NOTE} color={C.slate}>
                <Text style={{ color: C.muted }}>{'Skills: '}</Text>
                {breakLines([{ text: 'Skills: ' }, { text: clean(skills.join(' · ')) }], width, t(NOTE.size))[1].text}
              </T>
            )}
          </View>
          {end && <View style={{ alignSelf: 'center' }}>{end}</View>}
        </Row>
      ),
    };
  });
}

const IconBox = ({ size, radius, bg, border, style, children }) => (
  <View
    style={{
      width: d(size),
      height: d(size),
      borderRadius: d(radius),
      backgroundColor: bg,
      border: `${LINE} solid ${border}`,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      ...style,
    }}
  >
    {children}
  </View>
);

/** Cards of one width, `columns` in a row; each row a block. */
function gridBlocks(entries, columns, gap, cell) {
  const width = (CONTENT - d(gap) * (columns - 1)) / columns;
  const rows = [];
  for (let i = 0; i < entries.length; i += columns) rows.push(entries.slice(i, i + columns));
  return rows.map((row, i) => ({
    keep: true,
    after: i < rows.length - 1 ? d(gap) : 0,
    node: (
      <Row gap={d(gap)} wrap={false} align="stretch">
        {row.map((e, n) => (
          <View key={n} style={{ width }}>
            {cell(e)}
          </View>
        ))}
      </Row>
    ),
  }));
}

/** The column of "CHALLENGE", "SOLUTION", "IMPACT" beside a project's notes. */
const NOTE_LABEL = t(10.4) * 8.4;

/** A grey box: a project's notes, a publication's links. */
const box = { backgroundColor: C.box, border: `${LINE} solid ${C.lineSoft}` };

const levelBars = (level) => (level === 'Native' ? 6 : LEVELS.indexOf(level) + 1);

// ---------- Sections ----------

/** A section's blocks and the room under its name, or null with nothing in it to show. */
function sectionBlocks(sec) {
  if (sec.kind === 'text') {
    const style = { size: 15.2, lh: 1.667 };
    const blocks = richOf(sec.text, style, CONTENT);
    return (
      blocks.length > 0 && {
        room: 16,
        blocks: blocks.map((block, i) => ({
          keep: richHeight([block], style) < KEEP / 3,
          after: 0,
          node: <RichBlock block={block} first={i === 0} em={0.667} {...style} />,
        })),
      }
    );
  }

  const entries = shown(sec.entries);
  if (!entries.length) return null;

  if (sec.kind === 'skill') {
    const tags = entries.map((e) => e.name || e.title).filter(Boolean);
    return { room: 14, blocks: [{ keep: tags.length < 90, after: 0, node: <Tags tags={tags} /> }] };
  }

  if (sec.kind === 'lang') {
    return {
      room: 14,
      blocks: gridBlocks(entries, 3, 12, (e) => {
        const bars = levelBars(e.level);
        const note = e.note || LEVEL_NOTES[e.level] || '';
        return (
          <View style={{ ...box, flexGrow: 1, gap: d(9), paddingVertical: d(12), paddingHorizontal: d(14), borderRadius: d(13) }}>
            <Row gap={d(10)} rowGap={d(4)} style={{ justifyContent: 'space-between' }}>
              <T size={14.72} lh={1.286} weight={700}>
                {e.name}
              </T>
              {!!e.level && (
                <T size={12.8} lh={1.28} color={C.slate2}>
                  {e.level === 'Native' ? e.level : <Text style={{ fontWeight: 700, color: C.ink }}>{e.level}</Text>}
                  {e.level !== 'Native' && !!note && ` · ${clean(note)}`}
                </T>
              )}
            </Row>
            {bars > 0 && (
              <Row gap={d(3)} wrap={false}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <View key={n} style={{ flex: 1, height: d(5), borderRadius: d(2.5), backgroundColor: n <= bars ? C.gold : C.line }} />
                ))}
              </Row>
            )}
          </View>
        );
      }),
    };
  }

  switch (sec.schema) {
    case 'experience':
      return {
        room: 20,
        blocks: timelineBlocks(entries, (e) =>
          entryPieces({
            width: CONTENT - d(30),
            head: (
              <Head
                title={e.role}
                now={e.end === 'Present'}
                when={range(e.start, e.end)}
                sub={
                  <Sub
                    parts={[
                      e.company && (
                        <T {...SUB} weight={600} color={C.goldText}>
                          {e.company}
                        </T>
                      ),
                      e.location,
                    ]}
                  />
                }
              />
            ),
            texts: [e.desc],
            rest: [e.tags?.length > 0 && <Tags tags={e.tags} top={d(2)} />],
          }),
        ),
      };

    case 'education':
      return {
        room: 16,
        blocks: entries.map((e, n) => {
          const when = range(e.start, e.end);
          const desc = richOf(e.desc, EDU, CONTENT - d(38 + 14));
          return {
            keep: richHeight(desc, EDU) < KEEP,
            after: n < entries.length - 1 ? d(18) : 0,
            node: (
              <Row gap={d(14)} wrap={false} align="flex-start">
                <IconBox size={38} radius={11} bg={C.chip} border={C.line}>
                  <Icon glyph={Glyph.cap} size={d(18)} color={C.slate} />
                </IconBox>
                <View style={{ flex: 1, gap: d(3) }}>
                  <Row gap={d(12)} wrap={false} align="flex-start" style={{ justifyContent: 'space-between' }}>
                    <T size={15.68} lh={1.29} weight={800} style={{ flexShrink: 1 }}>
                      {e.degree}
                    </T>
                    {!!when && (
                      <T size={12.48} lh={(15.68 * 1.29) / 12.48} mono color={C.slate2} style={{ flexShrink: 0 }}>
                        {when}
                      </T>
                    )}
                  </Row>
                  <Dotted parts={[e.school, e.location]} size={13.76} lh={1.407} />
                  {desc.length > 0 && (
                    <View>
                      {desc.map((block, i) => (
                        <RichBlock key={i} block={block} first={i === 0} {...EDU} color={C.slate} />
                      ))}
                    </View>
                  )}
                </View>
              </Row>
            ),
          };
        }),
      };

    case 'certificates':
      return {
        room: 14,
        blocks: rowBlocks(entries, Glyph.medal, (e) => ({
          top: false,
          name: e.name,
          meta: [e.issuer, e.issueDate && `Issued ${e.issueDate}`, e.doesNotExpire ? 'No expiration' : e.expirationDate && `Expires ${e.expirationDate}`],
          link: { id: e.credentialId, url: e.credentialUrl, label: 'Credential' },
        })),
      };

    case 'courses':
      return {
        room: 6,
        blocks: rowBlocks(entries, Glyph.book, (e) => ({
          name: e.name,
          meta: [e.provider, e.category, e.completionDate && `Completed ${e.completionDate}`, e.durationHours && `${e.durationHours}h`],
          link: { id: e.certificateId, url: e.certificateUrl, label: 'Certificate' },
          html: e.desc,
          skills: e.skills,
        })),
      };

    case 'awards':
      return {
        room: 6,
        blocks: rowBlocks(entries, Glyph.trophy, (e) => ({
          name: e.name,
          meta: [e.organization, e.level, e.date],
          link: { url: e.link, label: 'View' },
          html: e.desc,
        })),
      };

    case 'website':
      return {
        room: 18,
        blocks: stackBlocks(entries, (e) => {
          const href = webUrl(e.url);
          const address = bare(e.url);
          const name = String(e.name || '').trim();
          return entryPieces({
            head: (
              <Head
                title={
                  <Out href={href} style={{ flexDirection: 'row', alignItems: 'center', gap: t(16.64) * 0.42, flexShrink: 1 }}>
                    <T size={16.64} lh={TITLE_LH / 16.64} weight={800} style={{ flexShrink: 1 }}>
                      {name || address}
                    </T>
                    {href && <Icon glyph={Glyph.external} size={t(16.64) * 0.84} color={C.goldText} />}
                  </Out>
                }
                pills={some([e.type && <GreyPill key="type">{e.type}</GreyPill>, e.featured && <GoldPill key="featured">Featured</GoldPill>])}
                sub={address && address.toLowerCase() !== name.toLowerCase() && <Sub parts={[withIcon(Glyph.globe, address)]} />}
              />
            ),
            texts: [e.desc],
          });
        }),
      };

    case 'interests':
      return {
        room: 14,
        blocks: gridBlocks(entries, 4, 10, (e) => {
          const tone = interestColor(e.color);
          return (
            <Row
              gap={d(11)}
              wrap={false}
              style={{ flexGrow: 1, justifyContent: 'center', paddingVertical: d(12), paddingHorizontal: d(14), borderRadius: d(14), border: `${LINE} solid ${C.line}` }}
            >
              {!!e.icon && (
                <IconBox size={36} radius={18} bg={tone.bg} border={tone.ring}>
                  <NamedIcon name={e.icon} size={d(18)} color={tone.ink} />
                </IconBox>
              )}
              <T size={13.76} lh={1.31} weight={700} style={{ flexShrink: 1 }}>
                {e.name}
              </T>
            </Row>
          );
        }),
      };

    case 'projects':
      return {
        room: 18,
        blocks: stackBlocks(entries, (e) => {
          const notes = [
            ['Challenge', e.challenge],
            ['Solution', e.solution],
            ['Impact', e.impact],
          ]
            .map(([label, html]) => [label, richOf(html, PROJECT_NOTE, CONTENT - 2 * (LINE + d(14)) - NOTE_LABEL - d(12))])
            .filter(([, blocks]) => blocks.length);
          const tags = [...new Set([...(e.technologies || []), ...(e.skills || [])])];
          const repo = webUrl(e.githubUrl);
          const about = notes.reduce((sum, [, blocks]) => sum + richHeight(blocks, PROJECT_NOTE), d(30));
          return entryPieces({
            head: (
              <Head
                title={e.name}
                now={!!e.currentlyWorking}
                when={range(e.start, e.currentlyWorking ? 'Present' : e.end)}
                sub={<Sub parts={[e.role]} />}
              />
            ),
            texts: [e.desc],
            rest: [
              notes.length > 0 && (
                <View about={about} style={{ ...box, gap: d(8), paddingVertical: d(12), paddingHorizontal: d(14), borderRadius: d(12) }}>
                  {notes.map(([label, blocks]) => (
                    <Row key={label} gap={d(12)} wrap={false} align="flex-start">
                      <View style={{ width: NOTE_LABEL }}>
                        <Mono size={10.4} lh={(PROJECT_NOTE.size * PROJECT_NOTE.lh) / 10.4} weight={600} color={C.goldText}>
                          {label}
                        </Mono>
                      </View>
                      <View style={{ flex: 1 }}>
                        {blocks.map((block, i) => (
                          <RichBlock key={i} block={block} first={i === 0} {...PROJECT_NOTE} />
                        ))}
                      </View>
                    </Row>
                  ))}
                </View>
              ),
              (tags.length > 0 || repo) && (
                <Row gap={d(12)} wrap={false} style={{ justifyContent: 'space-between' }}>
                  <View style={{ flexShrink: 1 }}>
                    <Tags tags={tags} top={d(2)} />
                  </View>
                  {repo && <IdLink url={e.githubUrl} label="Repository" />}
                </Row>
              ),
            ],
          });
        }),
      };

    case 'organisations':
      return {
        room: 16,
        blocks: entries.map((e, n) => {
          const pieces = entryPieces({
            width: CONTENT - 2 * (LINE + d(22)),
            head: (
              <Head
                title={e.name}
                now={!!e.currentlyActive}
                pills={e.type && <GreyPill>{e.type}</GreyPill>}
                when={range(e.start, e.currentlyActive ? 'Present' : e.end)}
                sub={<Sub parts={[e.role]} />}
              />
            ),
            texts: [e.desc, e.achievements],
          });
          return {
            keep: pieces.reduce((sum, piece) => sum + piece.height, 0) <= KEEP,
            after: n < entries.length - 1 ? d(12) : 0,
            node: (
              <View style={{ paddingVertical: d(18), paddingHorizontal: d(22), borderRadius: d(16), border: `${LINE} solid ${C.line}` }}>
                <Pieces pieces={pieces} />
              </View>
            ),
          };
        }),
      };

    case 'publications':
      return {
        room: 18,
        blocks: stackBlocks(entries, (e) => {
          const doi = String(e.doi || '').trim();
          const url = webUrl(e.url);
          const authors = some(e.coAuthors);
          return entryPieces({
            head: (
              <Head title={e.title} pills={e.type && <GreyPill>{e.type}</GreyPill>} when={e.date} sub={e.publisher && <Sub parts={[withIcon(Glyph.doc, e.publisher)]} />} />
            ),
            texts: [e.desc],
            rest: [
              (doi || url || authors.length > 0) && (
                <Row gap={d(12)} style={{ ...box, justifyContent: 'space-between', paddingVertical: d(10), paddingHorizontal: d(12), borderRadius: d(11) }}>
                  {(doi || url) && (
                    <Row gap={d(14)} rowGap={d(6)} style={{ flexShrink: 1 }}>
                      {!!doi && (
                        <T size={12.4} lh={1.22} mono color={C.slate2} style={{ flexShrink: 1 }}>
                          {`DOI ${doi}`}
                        </T>
                      )}
                      {url && <IdLink url={url} label="View publication" />}
                    </Row>
                  )}
                  {authors.length > 0 && (
                    <Row gap={t(13.76) * 0.46} wrap={false} style={{ flexShrink: 1 }}>
                      <Icon glyph={Glyph.people} size={t(13.76) * 1.08} />
                      <RichBlock
                        first
                        size={13.76}
                        lh={1.31}
                        color={C.slate}
                        block={{
                          kind: 'text',
                          runs: [{ text: 'with ' }, ...authors.flatMap((name, i) => [...(i ? [{ text: ', ' }] : []), { text: clean(name), bold: true }])],
                        }}
                      />
                    </Row>
                  )}
                </Row>
              ),
            ],
          });
        }),
      };

    default:
      // The candidate's own sections.
      return {
        room: 18,
        blocks: stackBlocks(entries, (e) =>
          entryPieces({
            head: <Head title={e.title} when={range(e.start, e.end)} sub={<Sub parts={[e.subtitle, withIcon(Glyph.pin, e.location)]} />} />,
            texts: [e.desc],
            rest: [e.tags?.length > 0 && <Tags tags={e.tags} top={d(2)} />],
          }),
        ),
      };
  }
}

// ---------- The top: name, role, contacts, work preferences ----------

const yearsText = (years) => {
  const n = Number(years);
  return Number.isFinite(n) && n > 0 ? `${n} ${n === 1 ? 'year' : 'years'}` : '';
};

const Contact = ({ item, first }) => {
  const size = 13.76;
  return (
    <Out
      href={item.href}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t(size) * 0.52,
        minHeight: t(37),
        paddingHorizontal: t(size) * 0.96,
        flexShrink: 1,
        ...(first ? {} : { borderLeft: `${LINE} solid ${C.lineSoft}` }),
      }}
    >
      <Icon glyph={Glyph[item.icon]} size={t(size) * 1.11} />
      <T size={size} lh={1.2} weight={500} style={{ flexShrink: 1 }}>
        {item.text}
      </T>
    </Out>
  );
};

const Header = ({ name, role, years, location, contacts }) => (
  <View style={{ gap: d(20) }}>
    <View style={{ gap: d(6) }}>
      <T size={27.2} lh={1.19} weight={800} track={-0.02}>
        {name || 'No name'}
      </T>
      {(!!role || !!yearsText(years)) && (
        <Row gap={d(10)} rowGap={d(6)}>
          {!!role && (
            <T size={16.64} lh={1.375} weight={600} style={{ flexShrink: 1 }}>
              {role}
            </T>
          )}
          {!!yearsText(years) && (
            <Pill size={12.5} height={1.92} side={0.72} bg={C.goldSoft} border={C.goldBd} color={C.goldText}>
              {yearsText(years)}
            </Pill>
          )}
        </Row>
      )}
      {!!location && (
        <Row gap={d(6)} wrap={false}>
          <Icon glyph={Glyph.pin} size={d(15)} />
          <T size={14.4} lh={1.29} color={C.slate}>
            {location}
          </T>
        </Row>
      )}
    </View>
    {contacts?.length > 0 && (
      <Row gap={d(12)} rowGap={d(10)} style={{ justifyContent: 'space-between', paddingTop: d(20), borderTop: `${LINE} solid ${C.lineSoft}` }}>
        {contacts.map((group) => (
          <Row key={group[0].key} wrap={false} align="stretch" style={{ maxWidth: '100%', border: `${LINE} solid ${C.line}`, borderRadius: t(37 * 0.316) }}>
            {group.map((item, i) => (
              <Contact key={item.key} item={item} first={i === 0} />
            ))}
          </Row>
        ))}
      </Row>
    )}
  </View>
);

const Prefs = ({ items }) => (
  <Row wrap={false} align="stretch" style={{ border: `${LINE} solid ${C.line}`, borderRadius: d(16), overflow: 'hidden' }}>
    {items.map((item, i) => (
      <View
        key={item.label}
        style={{
          flexGrow: item.gold ? 1.3 : 1,
          flexBasis: 0,
          gap: d(7),
          paddingVertical: d(16),
          paddingHorizontal: d(22),
          backgroundColor: item.gold ? C.goldCell : undefined,
          ...(i ? { borderLeft: `${LINE} solid ${C.lineSoft}` } : {}),
        }}
      >
        <Mono size={10} lh={1.24} weight={600} color={item.gold ? C.goldLabel : C.muted}>
          {item.label}
        </Mono>
        <Row gap={d(5)}>
          <T size={15} lh={(24 * 788) / 976 / 15} weight={800} track={-0.01} color={item.gold ? C.goldText : C.ink}>
            {item.value}
          </T>
          {!!item.unit && (
            <T size={(13 * 788) / 976} lh={16 / 13} weight={600} color={C.goldLabel} style={onLineWith(15, (13 * 788) / 976)}>
              {item.unit}
            </T>
          )}
        </Row>
      </View>
    ))}
  </Row>
);

// ---------- The document ----------

/** Everything under the top as blocks, each section's name with its first one. */
function bodyBlocks(sections) {
  const parts = sections.map((sec) => ({ sec, body: !sec.hidden && sectionBlocks(sec) })).filter(({ body }) => body && body.blocks.length);
  return parts.flatMap(({ sec, body }, n) => {
    const [head, ...rest] = body.blocks;
    const title = sec.title ? <SectionTitle title={sec.title} room={body.room} /> : null;
    const first = {
      ...head,
      node: (
        <>
          {title}
          {head.node}
        </>
      ),
      // Too tall to hold in one piece: the name still asks for some of it on the same page.
      ahead: title && !head.keep,
    };
    const blocks = first.ahead ? [{ node: title, keep: true, after: 0, ahead: true }, { ...head }, ...rest] : [first, ...rest];
    // The room between two sections goes under the last block, so a new page starts at its top.
    if (n < parts.length - 1) blocks[blocks.length - 1] = { ...blocks[blocks.length - 1], after: d(28) };
    return blocks;
  });
}

/**
 * The CV: `cv` is what the drawer shows, `{ name, role, years, location, contacts, prefs,
 * sections }` (contacts as contactGroups gives them, prefs as CvPrefs takes them, the sections in
 * order without the work preferences).
 */
export const CvPdf = ({ cv }) => (
  <Fonts.Provider value={familiesFor(JSON.stringify(cv))}>
    <Document title={`CV ${clean(cv.name)}`.trim()} creator="Talentmon" producer="Talentmon">
      {/* No lineHeight here: it belongs to each text (kit's T), a page's own would cut them. */}
      <Page size="A4" style={{ paddingTop: MARGIN.top, paddingBottom: MARGIN.bottom, paddingHorizontal: MARGIN.side, color: C.ink }}>
        <View wrap={false} style={{ marginBottom: d(28) }}>
          <Header {...cv} />
          {cv.prefs?.length > 0 && (
            <View style={{ marginTop: d(28) }}>
              <Prefs items={cv.prefs} />
            </View>
          )}
        </View>
        {bodyBlocks(cv.sections || []).map((block, i) => (
          <View key={i} wrap={!block.keep} minPresenceAhead={block.ahead ? 60 : undefined} style={{ marginBottom: block.after }}>
            {block.node}
          </View>
        ))}
      </Page>
    </Document>
  </Fonts.Provider>
);

/** The CV as a PDF file (a Blob). */
export async function cvPdfBlob(cv) {
  await loadFonts(JSON.stringify(cv));
  return pdf(<CvPdf cv={cv} />).toBlob();
}
