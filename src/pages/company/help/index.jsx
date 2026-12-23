import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContactSupport from 'pages/candidate/candidate-help/ContactSupport';
import { Callout, Cards, LegalCards, Path, SectionHead, StepRow } from 'pages/candidate/candidate-help/CandidateHelpParts';
import c from 'pages/candidate/candidate-help/styles/candidateHelp.module.scss';
import { COMPANY_LEGAL } from 'pages/landing/legal/legalSummaries';
import { cn } from 'utils/cn';
import {
  Cell,
  CellRows,
  CheckCards,
  FeedbackList,
  FigRow,
  FreeOrCredit,
  HeadTitle,
  HireStepper,
  LabelledPanel,
  Notes,
  Panel,
  RatingWindow,
  ReputationList,
  SalaryCap,
  SeatsCard,
  ShotPanel,
  StepLegend,
  TextSteps,
  WhatTheyRate,
} from './CompanyHelpParts';
import { Figure, Lightbox, MODAL_RADIUS, Toc, scrollToSection, useHelpPage } from './HelpParts';
import {
  ApplyDemo,
  BestFirst,
  CitiesDemo,
  DemoCard,
  EveryFilterDemo,
  FilterRows,
  HalfDemo,
  ListsDemo,
  MatchAnyDemo,
  MatchAverage,
  PositionDemo,
  RangeDemo,
  RankChoices,
  SkillsDemo,
  WholeWordsDemo,
} from './SearchDrawings';
import helpStyles from './styles/help.module.scss';
import x from './styles/companyHelp.module.scss';

// Company guide behind "Help & support" in the profile menu, laid out per the CoHelp1-4
// mockups (2026-12-23) in the app's own fonts and sizes, in the candidate guide's look.
// "On this page" and the screenshots stay as they were. Screenshots live in public/help
// and are made with scripts/help-screenshots.mjs. It ends with Contact support and the
// legal pages (user, 2026-12-22), as the candidate guide does.

const SECTIONS = [
  { id: 'profile', label: 'Company profile', icon: 'Building2' },
  { id: 'credits', label: 'Credits', icon: 'Coins' },
  { id: 'search', label: 'Search', icon: 'Search' },
  { id: 'bookmarks', label: 'Bookmarks', icon: 'Bookmark' },
  { id: 'unlock', label: 'Unlocking', icon: 'LockOpen' },
  { id: 'purchased', label: 'Purchased', icon: 'ShoppingBag' },
  { id: 'team', label: 'Team', icon: 'Users' },
  { id: 'reputation', label: 'Reputation', icon: 'Star' },
  { id: 'support', label: 'Contact support', icon: 'LifeBuoy' },
  { id: 'legal', label: 'Terms and policies', icon: 'Scale' },
];

const PILLARS = [
  { icon: 'MegaphoneOff', title: 'No job ads', text: 'No writing, posting or promoting listings, then waiting for someone to apply.' },
  { icon: 'ListFilter', title: 'No CV piles', text: 'Filters do the reading. You only see candidates who match what you need.' },
  { icon: 'Handshake', title: 'Direct contact', text: 'Unlock a profile and reach the candidate yourself by email, phone or LinkedIn.' },
];

const FLOW = [
  { target: 'profile', icon: 'Building2', title: 'Complete your profile', text: 'Required fields, then save' },
  { target: 'credits', icon: 'Coins', title: 'Buy Credits', text: '1 Credit = 1 unlock' },
  { target: 'search', icon: 'Search', title: 'Search & shortlist', text: 'Filters and bookmarks' },
  { target: 'unlock', icon: 'LockOpen', title: 'Unlock', text: 'Reveal name and contacts' },
  { target: 'purchased', icon: 'Handshake', title: 'Contact & hire', text: 'Reach out, track progress' },
];

// The required fields of Company information and Filter settings (backend company profile-complete check).
const REQUIRED_FIELDS = ['Company name', 'Year founded', 'Industry', 'City', 'Country', 'Address'];

const FILTER_GROUPS = [
  { icon: 'Search', name: 'Basic search', text: 'Position, one or more cities and countries' },
  { icon: 'Euro', name: 'Salary', text: 'Range for the candidate’s salary minimum, typed in the currency you pick, in the net or gross, per month or per year that salaries are shown in' },
  { icon: 'GraduationCap', name: 'Experience & education', text: 'Years of experience, from – to, and one or more education levels' },
  { icon: 'Sparkle', name: 'Skills', text: 'Specific skills, any or all of them; a category only narrows the list to pick from' },
  { icon: 'Globe', name: 'Languages', text: 'Languages at the levels you tick, any or all of them' },
  { icon: 'Building2', name: 'Industry', text: 'Industry, then subindustry' },
  { icon: 'Award', name: 'Certifications', text: 'Any certification, or specific ones, any or all of them; family and issuer only narrow the list' },
  { icon: 'Route', name: 'Status & preferences', text: 'Actively searching or open to offers, job type, work mode, notice period, relocation and business travel' },
];

const PURCHASED_CARD = [
  { icon: 'Mail', title: 'Contact', text: 'Email and phone with a copy button (click to write or call), and a link to their LinkedIn.' },
  { icon: 'FileText', title: 'Open CV', text: 'The full CV, with Send email and Print. Choose “Save as PDF” in the print dialog to keep a PDF.' },
  { icon: 'Download', title: 'Download CV', text: 'Saves a copy of the CV to your computer.' },
  { icon: 'FilePenLine', title: 'Notes', text: 'The button beside the name opens the same notes as on Bookmarked. Each shows who wrote it and when; your whole team sees them and can edit them.' },
  { icon: 'Route', title: 'Hire tracking', text: 'The bar at the bottom shows the current status. Open it to see the steps: click one, or use Move to and Reject. Undo puts a rejected candidate back on their step.' },
  { icon: 'BriefcaseBusiness', title: 'Hiring for', text: 'The position you’re considering them for: pick one you already use or type a new one. It fills in the hire form, and the pipeline can show one position at a time.' },
  { icon: 'LockOpen', title: 'Unlocked date', text: 'When the profile was unlocked, and by whom.' },
];

// ----- Page -----

const CompanyHelp = () => {
  const { activeId, zoomed, setZoomed } = useHelpPage(SECTIONS);

  return (
    <div className={c.page}>
      <main className={c.shell}>
        {/* ===== Hero ===== */}
        <section className={c.hero}>
          <div className={c.heroCopy}>
            <span className={c.heroEyebrow}>
              <Icon name="LifeBuoy" size={14} />
              Help & support
            </span>
            <h1>How Talentmon works</h1>
            <p className={c.heroLead}>
              Talentmon lets you reach the people you want to hire <em>directly</em>. No job ads, no waiting for
              applications, no scrolling through hundreds of CVs.
            </p>
            <p className={c.heroText}>
              You describe the person you’re looking for with filters, see only the candidates who match, and contact
              them yourself. Every candidate here has a profile because they’re open to new opportunities. Profiles stay
              anonymous until you unlock them: you see experience, skills, salary minimum and availability, but not the
              name, photo, contact details or employers. When a profile looks right, unlock it for one Credit and reach
              out.
            </p>
          </div>

          <div className={c.pillars}>
            {PILLARS.map((pillar) => (
              <div key={pillar.title} className={c.pillar}>
                <span className={c.pillarHead}>
                  <span className={c.pillarIcon}><Icon name={pillar.icon} size={18} /></span>
                  <b>{pillar.title}</b>
                </span>
                <span>{pillar.text}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ===== The flow in five steps ===== */}
        <StepRow flow steps={FLOW} onPick={scrollToSection} label="Your hiring flow" />

        <div className={c.layout}>
          <Toc sections={SECTIONS} activeId={activeId}>
            <button type="button" className={helpStyles.tocSupport} onClick={() => scrollToSection('support')}>
              <Icon name="Mail" size={15} />
              Contact support
            </button>
          </Toc>

          <div className={c.content}>
            {/* ===== 1. Company profile ===== */}
            <section id="profile" className={c.section}>
              <SectionHead
                num={1}
                icon="Building2"
                eyebrow="Step 1"
                title="Complete your company profile"
                subtitle="It’s the first thing candidates see when you get in touch."
              />
              <ShotPanel
                figure={
                  <Figure
                    src="/help/profile-required.webp"
                    alt="Company information with the 'Complete your company profile' banner"
                    caption="The banner lists the required fields that are still empty."
                    onZoom={setZoomed}
                  />
                }
              >
                <p className={c.p}>
                  You sign up with just your company name. Before <b>Search</b>, <b>Bookmarked</b>, <b>Purchased</b> and{' '}
                  <b>Credits</b> open up, fill in the required fields and save. Until then, a banner at the top of the
                  settings page lists exactly what’s still missing.
                </p>
                <Path>Profile menu → Company profile → Company information</Path>
              </ShotPanel>

              <Panel>
                <div className={x.required}>
                  <HeadTitle icon="Check">Required fields</HeadTitle>
                  <div className={x.fieldChips}>
                    {REQUIRED_FIELDS.map((field) => (
                      <span key={field}>
                        <span className={x.fieldCheck}><Icon name="Check" size={11} strokeWidth={3} /></span>
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
                <CellRows
                  divided
                  rows={[
                    [
                      { icon: 'Mail', title: 'Company email', text: 'Your login email, filled in for you.' },
                      { icon: 'FileText', title: 'Description', text: 'Up to 1,000 characters about what you do and how you work. Candidates read it first, so make it count.' },
                    ],
                    [
                      { icon: 'Users', title: 'Company size', text: 'Size also sets how many team accounts you get (see Team). After the first choice, it can be changed once a year.' },
                      { icon: 'Wallet', title: 'Payment currency', text: 'The currency your card is charged in when you buy Credits (see Credits).' },
                    ],
                    [
                      {
                        icon: 'Euro',
                        title: 'Salary view',
                        text: <>On the <b>Filter settings</b> tab. Sets how your team sees candidates’ salaries: net or gross, per month or per year, and the currency of the salary filter (see <b>Salaries</b> under Search).</>,
                      },
                    ],
                  ]}
                />
              </Panel>

              <Panel small>
                <CellRows
                  rows={[[
                    { icon: 'Sparkles', title: 'Fill in the rest too', text: 'Contact email, phone, LinkedIn, website, work mode, flexible hours and benefits are optional, but a complete profile gets more replies.' },
                    { icon: 'Eye', title: 'Preview profile', text: 'The Preview profile button at the top of the settings page shows your page exactly as candidates see it.' },
                    { icon: 'Save', title: 'Don’t forget to save', text: 'Changes on this tab are saved with the Save button. As soon as the required fields are saved, you are taken to Search.' },
                  ]]}
                />
              </Panel>
            </section>

            {/* ===== 2. Credits ===== */}
            <section id="credits" className={c.section}>
              <SectionHead
                num={2}
                icon="Coins"
                eyebrow="Step 2"
                title="Buy Credits"
                subtitle="One Credit unlocks one candidate profile."
              />
              <Panel>
                <div className={x.costPanel}>
                  <div className={x.costIntro}>
                    <p className={c.p}>
                      Credits are how you pay on Talentmon. Searching, filtering, previewing CVs and bookmarking are all
                      free. You only spend a Credit when you unlock a candidate’s full profile and contact details.
                    </p>
                  </div>
                  <FreeOrCredit />
                </div>
              </Panel>
              <TextSteps
                label="Buying Credits"
                steps={[
                  { icon: 'Coins', text: <>Click <b>Credits</b> in the top bar, then <b>Buy Credits</b> (or open the <b>Purchase</b> tab).</> },
                  { icon: 'ShoppingCart', text: <>Pick a package and click <b>Buy now</b>. The bigger the package, the lower the price per unlock.</> },
                  { icon: 'FileText', text: <>Check the summary and click <b>Continue to payment</b>.</> },
                  { icon: 'CreditCard', text: <>Pay in Paddle’s secure checkout, by card or PayPal. The Credits land on your balance right away.</> },
                ]}
              />
              <Figure
                src="/help/credits-packages.webp"
                alt="Credit packages on the Purchase tab"
                caption="Packages on the Purchase tab, with the price per unlock and the bookmark bonus."
                onZoom={setZoomed}
              />
              <Panel>
                <CellRows
                  rows={[
                    [
                      { icon: 'Infinity', title: 'Credits never expire', text: 'Buy once and use them whenever you need them.' },
                      { icon: 'Users', title: 'One balance for the team', text: 'Everyone on your team can buy Credits and spends from the same balance. It is always shown in the top bar.' },
                      { icon: 'Bookmark', title: 'Bonus bookmark slots', text: 'Larger packages add extra bookmark slots for 6 months. The bonus is shown on each package.' },
                    ],
                    [
                      { icon: 'History', title: 'History', text: 'Every purchase and unlock, grouped by day, with totals at the top and Export CSV. With a team, it shows who made each one.' },
                      { icon: 'ChartColumn', title: 'Analytics', text: 'Hire rate, cost per hire and time to hire, where your unlocked candidates are now, and what each team member unlocked.' },
                    ],
                    [
                      { icon: 'Euro', title: 'Prices in EUR', text: 'Prices are in euros and include VAT. Your card is charged in your payment currency (Company information → Payments). If that isn’t EUR, Paddle converts the price at the day’s rate, and the Purchase tab and checkout tell you so. History always shows EUR.' },
                    ],
                  ]}
                />
              </Panel>

              <ShotPanel
                figure={
                  <Figure
                    src="/help/credits-payment-methods.webp"
                    alt="Payment tab with a saved card and the list of saved cards"
                    caption="The Payment tab, with Manage cards open."
                    onZoom={setZoomed}
                  />
                }
                foot={
                  <Notes
                    items={[
                      { icon: 'KeyRound', text: <><b>Manage cards</b> lists every saved card. Only the account owner sees it and can remove cards.</> },
                      { icon: 'Eye', text: <>The rest of the team gets <b>See other cards</b>: the same list, without Remove.</> },
                      { icon: 'CreditCard', text: 'To add another card, pay with it at checkout and tick the box to save it.' },
                      { icon: 'ShieldCheck', text: 'Card details stay with Paddle. Talentmon only shows the card type, last four digits and expiry date.' },
                    ]}
                  />
                }
              >
                <HeadTitle icon="CreditCard">Saved cards</HeadTitle>
                <p className={c.p}>
                  At checkout, tick <b>Save my card details</b> to keep your card for next time. The next checkout offers
                  it, so nobody has to type it in again. Saved cards belong to the company: anyone on the team can pay
                  with them, or with a new card.
                </p>
                <Path>Credits → Payment</Path>
              </ShotPanel>

              <ShotPanel
                figure={
                  <Figure
                    src="/help/credits-alert.webp"
                    alt="Low balance alert on the Settings tab"
                    caption="The alert level, the current balance and the notifications your team gets."
                    onZoom={setZoomed}
                  />
                }
                foot={
                  <Notes
                    items={[
                      { icon: 'ArrowUpDown', text: 'Any whole number from 1 to 100, with quick picks and a suggestion of about a week of unlocks at your team’s pace.' },
                      { icon: 'Coins', text: 'The balance in the top bar turns amber at the alert level.' },
                      { icon: 'Bell', text: <>With <b>Notify the team</b> on, everyone gets a bell notification when the balance reaches the level, and again at zero. Each alert is sent once.</> },
                      { icon: 'KeyRound', text: 'Only the account owner changes the alert. The rest of the team sees how it’s set.' },
                    ]}
                  />
                }
              >
                <HeadTitle icon="Bell">Low balance alert</HeadTitle>
                <p className={c.p}>
                  Get a heads-up before your team runs out of Credits. Pick an alert level: when your balance drops to
                  that many Credits or fewer, you count as running low. It’s on by default at 5 Credits.
                </p>
                <Path>Credits → Settings</Path>
              </ShotPanel>
            </section>

            {/* ===== 3. Search ===== */}
            <section id="search" className={c.section}>
              <SectionHead
                num={3}
                icon="Search"
                eyebrow="Step 3"
                title="Search candidates"
                subtitle="Describe who you need and see only the people who fit."
              />
              <p className={c.p}>
                Search is where you’ll spend most of your time. Set the filters on the left, such as position, city,
                skills or salary, and click <b>Apply filters</b> (or press Enter in a field you typed in). The number of
                matching candidates is shown above the results; <b>Load more candidates</b> at the bottom adds the next 12.
              </p>
              <Figure
                src="/help/search-overview.webp"
                alt="Candidate search with filters on the left and results on the right"
                caption="Filters on the left, matching candidates on the right."
                onZoom={setZoomed}
              />

              <h3 className={c.subTitle}>Filters</h3>
              <FilterRows rows={FILTER_GROUPS} />

              <h3 className={c.subTitle}>How the filters work</h3>
              <div className={x.demoStack}>
                <DemoCard icon="Send" title="Apply to search" center demo={<ApplyDemo />}>
                  Nothing is searched until you click <b>Apply filters</b> at the bottom of the filters (or press Enter in
                  Position, City or a salary field), so you can set several at once. <b>Clear all</b>, a saved filter and
                  taking off the last filter search straight away.
                </DemoCard>
                <div className={x.cols3}>
                  <DemoCard icon="Filter" title="Every filter counts" demo={<EveryFilterDemo />}>
                    Everyone in the results passes every filter you set. An empty filter doesn’t narrow anything.
                  </DemoCard>
                  <DemoCard icon="Layers" title="Match any or all" demo={<MatchAnyDemo />}>
                    With two or more skills, languages or certificates picked, choose <b>Match any</b> (at least one of
                    them) or <b>Match all</b> (every one).
                  </DemoCard>
                  <DemoCard icon="MapPin" title="Several cities" demo={<CitiesDemo />}>
                    <b>City</b> takes several cities, any of them. It suggests the cities where candidates live, in the
                    countries you picked.
                  </DemoCard>
                </div>
                <div className={x.cols2}>
                  <DemoCard icon="Search" title="Lists to pick from" demo={<ListsDemo />}>
                    <b>Skill category</b>, <b>certification family</b> and <b>issuing organization</b> don’t filter on their
                    own: they narrow the list you pick from, and <b>Select all</b> then picks everything in it. If you
                    apply one of them with nothing picked, the list is marked: pick something, use Select all, or clear it.
                  </DemoCard>
                  <DemoCard icon="FileText" title="Whole words" demo={<WholeWordsDemo />}>
                    Position and skills match whole words, so “Java” doesn’t find “JavaScript”. The position is looked for
                    in the candidate’s headline and job titles, skills in their skills, their jobs and the descriptions.
                    Anything a candidate hides from their CV doesn’t count.
                  </DemoCard>
                </div>
              </div>

              <Callout tone="blue" icon="Save" title="Save your filters">
                Found a combination that works? Click <b>Save filter</b> at the bottom of the filters and give it a name.
                It appears under <b>Your filters</b> at the top, and one click runs it again. Adjust it and click{' '}
                <b>Update filter</b>, or remove it with the bin icon.
              </Callout>

              <Panel>
                <div className={x.creamSplit}>
                  <div className={x.creamText}>
                    <HeadTitle icon="Target">Match: the best fits first</HeadTitle>
                    <p className={c.p}>
                      Filters decide <b>who</b> you see, Match decides the <b>order</b>. Results come <b>best match
                      first</b>, and the ring on each card shows the candidate’s Match: how much of what you searched for
                      they have. 100% means everything you asked for. With the same Match, the newest come first.
                    </p>
                  </div>
                  <div className={x.cream}><BestFirst /></div>
                </div>
              </Panel>
              <Figure
                src="/help/search-match.webp"
                alt="Search for Frontend Developer with React, TypeScript and Jest: three cards with 100%, 83% and 75% Match"
                caption="Frontend Developer with React, TypeScript and Jest. The first candidate has it all, the second 2 of the 3 skills, the third the position only from an earlier job."
                onZoom={setZoomed}
              />

              <h3 className={c.subTitle}>What counts toward Match</h3>
              <div className={x.demoStack}>
                <div className={x.cols2}>
                  <DemoCard icon="BriefcaseBusiness" title="Position" demo={<PositionDemo />}>
                    100% when it is the candidate’s headline or current job. If only an earlier job had it, 50%, and more
                    of their jobs with it raise that: 2 of 3 jobs make 75%.
                  </DemoCard>
                  <DemoCard icon="Sparkle" title="Skills" demo={<SkillsDemo />}>
                    The share of the skills you picked that the candidate has: 2 of 3 make 67%. Up to 10 picks count, so
                    with a whole category selected, 8 of them already make 80%. With Match all, everyone found has them all.
                  </DemoCard>
                </div>
                <div className={x.cols3}>
                  <DemoCard icon="Globe" title="Languages" demo={<HalfDemo has="English · B2" misses="German" />}>
                    The share of the languages you picked that the candidate speaks at one of the levels you ticked.
                  </DemoCard>
                  <DemoCard icon="Award" title="Certifications" demo={<HalfDemo has="AWS" misses="Scrum" />}>
                    The share of the certificates you picked that the candidate has. Family and issuer only narrow the
                    list, so they don’t count.
                  </DemoCard>
                  <DemoCard
                    icon="CalendarDays"
                    title="Years of experience"
                    demo={<RangeDemo from="2 years" to="8 years" label="More is better" better="right" />}
                  >
                    The same as salary, with More is better or Fewer is better.
                  </DemoCard>
                </div>
                <DemoCard
                  icon="Euro"
                  title="Salary"
                  center
                  demo={<RangeDemo from="€2,000" to="€4,000" label="Lower is better" better="left" />}
                >
                  Only when Filter settings says which end of your range ranks higher: that end counts 100%, the other
                  50%, and in between in proportion. Otherwise salary only filters.
                </DemoCard>
              </div>

              <Panel>
                <div className={x.creamSplit}>
                  <div className={x.creamText}>
                    <p className={c.p}>
                      Each part your search uses counts the same, and Match is their average: all your skills (100%) and 1
                      of 2 languages (50%) make 75%. Industry, location, education, status and preferences don’t count
                      toward Match, they only decide who is shown. When a search uses nothing that counts, there is no
                      ring and the newest come first.
                    </p>
                  </div>
                  <div className={x.cream}><MatchAverage /></div>
                </div>
              </Panel>
              <Cards
                items={[
                  { icon: 'ArrowUpDown', title: 'Sort and view', text: <>Use <b>Sort</b> to order the results by newest, experience or salary instead, and switch between grid and list view with the buttons next to it.</> },
                  { icon: 'Bookmark', title: 'Match in Bookmarked', text: <><b>Bookmarked</b> shows the Match a candidate had when you saved them; Purchased doesn’t show Match.</> },
                ]}
              />

              <Panel>
                <div className={x.panelTop}>
                  <HeadTitle icon="Scale">Which salaries and years rank higher</HeadTitle>
                  <p className={c.p}>
                    Whether a lower or a higher salary, and more or fewer years of experience, should come first depends on
                    the role, so your company chooses it in <b>Company profile settings → Filter settings</b>, in the{' '}
                    <b>Match</b> card:
                  </p>
                  <span className={x.crumbs}>
                    <span>Company profile settings</span>
                    <Icon name="ChevronRight" size={14} strokeWidth={2.2} />
                    <span>Filter settings</span>
                    <Icon name="ChevronRight" size={14} strokeWidth={2.2} />
                    <span>Match</span>
                  </span>
                </div>
                <RankChoices />
                <div className={x.rankNotes}>
                  <span><Icon name="Filter" size={16} />With No preference, that range only filters and doesn’t change Match.</span>
                  <span>
                    <Icon name="KeyRound" size={16} />
                    The choice holds for everyone’s searches in your company. Only the account owner can change it, with
                    Save at the bottom of the page.
                  </span>
                </div>
              </Panel>
              <div className={x.figCenter}>
                <Figure
                  src="/help/filter-settings-match.webp"
                  alt="The Match card in Filter settings: what counts toward Match and the salary and years choices"
                  caption="Filter settings → Match. Here a lower salary and more years rank higher."
                  onZoom={setZoomed}
                />
              </div>

              <Panel>
                <div className={x.panelTop}>
                  <HeadTitle icon="Euro">Salaries</HeadTitle>
                  <p className={c.p}>
                    Candidates give their salary minimum both net and gross. Your team sees it the way your company set
                    under <b>Salary view</b> in Filter settings, for example net per month, and the <b>Salaries</b> button
                    next to the number of candidates found says which. Cards and CVs always show the amount in the
                    candidate’s own currency.
                  </p>
                </div>
                <CellRows
                  divided
                  rows={[[
                    { icon: 'Layers', title: 'Switch the view', text: <>Switch between net and gross, or per month and per year, with the <b>Salaries</b> button on Search, Bookmarked and Purchased. The switch holds on all three until you close the tab or sign out, then your company’s setting applies again.</> },
                    { icon: 'Filter', title: 'Salary filter', text: 'The Salary filter’s range is typed in the currency you pick there and compared with each candidate’s salary at today’s exchange rate, updated daily. It keeps the net or gross and month or year it was typed in, so switching how salaries are shown doesn’t change who matches.' },
                  ]]}
                />
                <div className={x.panelFoot}>
                  <Icon name="ArrowUpDown" size={16} />
                  Sorting by salary follows the way salaries are shown.
                </div>
              </Panel>

              <h3 className={c.subTitle}>Reading a candidate card</h3>
              <ShotPanel
                figureFirst
                bare
                width={380}
                figure={
                  <Figure
                    src="/help/search-card.webp"
                    alt="An anonymous candidate card"
                    caption="Until you unlock, the name and photo are hidden."
                    onZoom={setZoomed}
                  />
                }
                foot={
                  <CellRows
                    divided
                    rows={[[
                      { icon: 'LockOpen', title: 'Unlock', text: 'Reveals the full profile for one Credit (see step 5).' },
                      { icon: 'Eye', title: 'Preview', text: 'Opens the CV on the side: summary, work experience, education, skills and languages.' },
                      { icon: 'Bookmark', title: 'Bookmark', text: 'Saves the candidate to your shortlist. Free.' },
                    ]]}
                  />
                }
              >
                <div className={cn(x.cellStack, x.cellStackFill)}>
                  <Cell
                    icon="Eye"
                    tone="green"
                    title="What you see"
                    text="Status (actively searching or open to offers), position, years of experience, salary minimum, location, work arrangement, notice period, top skills and a short summary."
                  />
                  <Cell icon="EyeOff" tone="grey" title="Hidden until you unlock" text="Name, photo, contact details and the names of their employers." />
                </div>
              </ShotPanel>
              <Figure
                src="/help/search-preview.webp"
                alt="CV preview panel next to the results"
                caption="The CV preview. You can bookmark or unlock straight from it."
                onZoom={setZoomed}
              />
            </section>

            {/* ===== 4. Bookmarks ===== */}
            <section id="bookmarks" className={c.section}>
              <SectionHead
                num={4}
                icon="Bookmark"
                eyebrow="Step 4"
                title="Shortlist with bookmarks"
                subtitle="Collect promising candidates before you spend any Credits."
              />
              <p className={c.p}>
                Click the bookmark icon on a card or in the CV preview to save a candidate to <b>Bookmarked</b>.
                Bookmarking is free. Use it to gather the best matches, compare them side by side and talk them over with
                your team before you decide who to unlock.
              </p>
              <Figure
                src="/help/bookmarks-overview.webp"
                alt="Bookmarked candidates page with the slots strip"
                caption="The strip under the title shows how many of your bookmark slots are in use."
                onZoom={setZoomed}
              />
              <Callout tone="blue" icon="Info" title="How many you can save">
                Your company list holds <b>10 candidates</b>, and package bonuses can raise it to <b>30</b>. Team members
                also get <b>5 personal slots</b> each, and only they can remove the candidates they save there. Bookmarks
                are a short “decide soon” list: unlock or remove candidates to make room for new ones.
              </Callout>

              <h3 className={c.subTitle}>On each card</h3>
              <FigRow
                figureFirst
                width={360}
                figure={
                  <Figure
                    src="/help/bookmarks-notes.webp"
                    alt="Bookmarked candidate card with a note"
                    caption="A bookmarked candidate with its notes open."
                    onZoom={setZoomed}
                  />
                }
              >
                <Panel small>
                  <CellRows
                    compact
                    rows={[
                      [{ icon: 'CalendarDays', title: 'Saved date', text: 'When the candidate was saved, and by whom when you work as a team.' }],
                      [{ icon: 'X', title: 'Remove', text: 'Takes the candidate off your list.' }],
                      [{ icon: 'LockOpen', title: 'Unlock', text: 'Unlock straight from your shortlist.' }],
                      [{ icon: 'Eye', title: 'Preview', text: 'Opens the CV.' }],
                      [{ icon: 'FilePenLine', title: 'Notes', text: 'Add notes on the candidate: Enter adds one, Shift + Enter starts a new line. Each shows who wrote it and when; your whole team sees them and can edit or delete them.' }],
                    ]}
                  />
                </Panel>
              </FigRow>

              <h3 className={c.subTitle}>Tools at the top</h3>
              <Cards
                columns={1}
                items={[
                  { icon: 'Filter', title: 'Filters', text: 'Who saved the candidate (when you work as a team), industry, experience, skills, salary and languages; More filters adds location, education, certifications and preferences. Lists offer only what your saved candidates have. With a CV open, the filters sit in a column beside the cards.' },
                ]}
              />
              <Cards
                columns={3}
                items={[
                  { icon: 'ArrowUpDown', title: 'Sort', text: 'Recently saved, oldest saved, experience, salary, best match or your custom order. Bookmarked remembers your last pick.' },
                  { icon: 'GripVertical', title: 'Reorder', text: <>Click <b>Reorder</b>, drag the cards into the order you want, then <b>Save order</b>. Cancel or Esc puts it back. The order is the same for your whole team.</> },
                  { icon: 'SquareCheck', title: 'Select', text: <>Click <b>Select multiple</b> and the cards you want, then unlock them all at once or remove them.</> },
                ]}
              />
              <Figure
                src="/help/bookmarks-select.webp"
                alt="Selecting several bookmarked candidates"
                caption="Select mode: unlock or remove several candidates at once."
                onZoom={setZoomed}
              />
            </section>

            {/* ===== 5. Unlock ===== */}
            <section id="unlock" className={c.section}>
              <SectionHead
                num={5}
                icon="LockOpen"
                eyebrow="Step 5"
                title="Unlock a profile"
                subtitle="One Credit reveals the person behind the profile."
              />
              <FigRow
                width={340}
                figure={
                  <Figure
                    src="/help/unlock-modal.webp"
                    alt="Unlock confirmation with price, balance after and the salary clause"
                    caption="The unlock confirmation."
                    radius={MODAL_RADIUS.unlock}
                    onZoom={setZoomed}
                  />
                }
              >
                <p className={c.p}>
                  When a candidate looks right, click <b>Unlock</b> on the card, in the CV preview or in Bookmarked. A
                  confirmation shows the price and what your balance will be afterwards.
                </p>
                <Callout tone="gold" icon="Scale" title="The salary clause">
                  By unlocking, you accept that <b>the salary minimum the candidate entered is the lowest you’ll offer
                  them</b>. The confirmation names both amounts, the one your team sees first, for example “€1,500 net /
                  month (€2,100 gross / month)”, and they’re kept with the unlock even if the candidate changes their
                  profile later. If net and gross don’t match, offering at least the gross amount meets the clause. That’s
                  what makes candidates trust the platform, and after a hire they’re asked whether it was honored (see
                  Reputation).
                </Callout>
              </FigRow>
              <h3 className={c.subTitle}>After you unlock</h3>
              <CheckCards
                items={[
                  'The name, photo, contact details and employers are revealed.',
                  <>The candidate moves to <b>Purchased</b>, where your whole team can see them. Their notes come along.</>,
                  'The profile stays unlocked. You never pay for the same candidate twice.',
                ]}
              />
            </section>

            {/* ===== 6. Purchased ===== */}
            <section id="purchased" className={c.section}>
              <SectionHead
                num={6}
                icon="ShoppingBag"
                eyebrow="Step 6"
                title="Contact and hire"
                subtitle="Everything you need to reach candidates and track your hiring."
              />
              <p className={c.p}>
                Every candidate you unlock lands in <b>Purchased</b>. Each card has their full details and the tools to
                take the conversation forward.
              </p>
              <Figure
                src="/help/purchased-overview.webp"
                alt="Purchased profiles page"
                caption="Your hiring numbers and the pipeline at the top, then the filters and your candidates."
                onZoom={setZoomed}
              />

              <h3 className={c.subTitle}>On each card</h3>
              <FigRow
                figureFirst
                width={360}
                figure={
                  <Figure
                    src="/help/purchased-card.webp"
                    alt="An unlocked candidate card with contact details"
                    caption="An unlocked candidate, with its note and Hire tracking open."
                    onZoom={setZoomed}
                  />
                }
              >
                <Cards columns={1} items={PURCHASED_CARD} />
              </FigRow>

              <Panel>
                <div className={cn(x.creamSplit, x.creamSplitWide)}>
                  <div className={x.creamText}>
                    <HeadTitle icon="Route">Track your hiring</HeadTitle>
                    <p className={c.p}>
                      Open <b>Hire tracking</b> on each card and move every candidate through your process step by step,
                      or mark them <b>Rejected</b>:
                    </p>
                    <StepLegend />
                  </div>
                  <div className={cn(x.cream, x.creamRoomy)}><HireStepper /></div>
                </div>
              </Panel>

              <h3 className={c.subTitle}>Find and follow candidates</h3>
              <LabelledPanel icon="Route" label="On the pipeline">
                <CellRows
                  rows={[[
                    { icon: 'Route', title: 'Pipeline', text: 'Each stage shows how many candidates are there, their share and how long they have been there on average. Click a stage to show only those.' },
                    { icon: 'BriefcaseBusiness', title: 'Hiring for', text: 'Pick a position above the pipeline to see only the candidates for it. The menu shows how many you unlocked and hired for each one.' },
                    { icon: 'Clock', title: 'Needs attention', text: 'Candidates still in your process with no status change for 14 days or more get a badge on their stage. Review shows them, the longest waiting first.' },
                  ]]}
                />
              </LabelledPanel>
              <LabelledPanel icon="Search" label="In the list">
                <div className={x.listCols}>
                  <div className={x.cellStack}>
                    <Cell icon="Search" title="Search" text="By name, email, phone, skills, notes or position." />
                    <Cell
                      icon="ArrowUpDown"
                      title="Sort"
                      text="Recently unlocked, longest waiting, recently updated, name, experience, salary, or who can start soonest. Cards and Table keep the same order."
                    />
                  </div>
                  <Cell
                    icon="Filter"
                    title="Filters"
                    text="Who unlocked them (when you work as a team) and when, industry, experience, skills and salary; More filters adds languages, location, education, certifications and preferences. Lists offer only what your candidates have. With a CV open, the filters sit in a column beside the cards, with Status and Hiring for."
                  />
                </div>
              </LabelledPanel>

              <ShotPanel
                width={440}
                figure={
                  <Figure
                    src="/help/purchased-feedback.webp"
                    alt="Hiring feedback form"
                    caption="The Hiring feedback form opens when you mark a candidate as Hired."
                    radius={MODAL_RADIUS.feedback}
                    onZoom={setZoomed}
                  />
                }
              >
                <HeadTitle icon="Star">Hiring feedback</HeadTitle>
                <p className={c.p}>When you choose <b>Hired</b>, a short <b>Hiring feedback</b> form opens:</p>
                <FeedbackList />
                <div className={x.greenNote}>
                  <Icon name="Handshake" size={18} />
                  It keeps the candidate pool high quality, and it’s what lets the candidate rate you back.
                </div>
              </ShotPanel>
              <Cards
                columns={1}
                items={[
                  {
                    icon: 'ChartColumn',
                    title: 'Cards, table and numbers',
                    text: <>Switch between <b>Cards</b> and <b>Table</b> view. The numbers at the top cover all your unlocked candidates: hire rate, then time and Credits per hire once you’ve hired someone, and the Credits you have left. <b>Analytics</b> at the end of them opens the full report on the Credits page.</>,
                  },
                ]}
              />
            </section>

            {/* ===== 7. Team ===== */}
            <section id="team" className={c.section}>
              <SectionHead
                num={7}
                icon="Users"
                eyebrow="Good to know"
                title="Work as a team"
                subtitle="Invite colleagues to search, bookmark and unlock under one company."
              />
              <p className={c.p}>
                Everyone on your team shares the company profile and the Credit balance, but each person signs in with
                their own account. Every unlock, bookmark and purchase shows who made it.
              </p>
              <TextSteps
                label="Inviting a teammate"
                steps={[
                  { icon: 'Building2', text: <>Go to <b>Company profile → Team</b>.</> },
                  { icon: 'Mail', text: <>Enter your colleague’s email and click <b>Send invite</b>.</> },
                  { icon: 'KeyRound', text: 'They get an email with a link to set their name and password. The link is valid for 7 days.' },
                ]}
              />
              <SeatsCard />
              <FigRow
                width={400}
                figure={
                  <Figure
                    src="/help/team.webp"
                    alt="Team tab in company settings"
                    caption="The Team tab in Company profile."
                    onZoom={setZoomed}
                  />
                }
              >
                <Cards
                  columns={1}
                  items={[
                    { icon: 'UserRound', title: 'One company per person', text: 'Each person can belong to only one company.' },
                    { icon: 'ShieldCheck', title: 'What only the owner can do', text: <>Only the account owner edits the company profile (including the salary view and payment currency), removes saved cards and changes the low balance alert, and can hand the account over to a teammate with <b>Make owner</b>.</> },
                  ]}
                />
              </FigRow>
            </section>

            {/* ===== 8. Reputation ===== */}
            <section id="reputation" className={c.section}>
              <SectionHead
                num={8}
                icon="Star"
                eyebrow="Good to know"
                title="Your reputation"
                subtitle="Candidates you unlock rate you back, anonymously."
              />
              <p className={c.p}>
                Talentmon works both ways. Once you unlock a candidate, everything becomes transparent for them too: they
                see who you are, and they get to hold you accountable.
              </p>
              <div className={x.rateGrid}>
                <RatingWindow />
                <WhatTheyRate />
              </div>
              <SalaryCap />
              <Cards
                ink
                columns={3}
                items={[
                  { icon: 'Lock', title: 'Completely anonymous', text: 'You see the score and the comment, never who left it.' },
                  { icon: 'Reply', title: 'One reply each', text: 'Reply once to each review, signed as your company; the candidate can answer once. Neither can be edited or deleted. If they update the review, you can reply again.' },
                  { icon: 'Flag', title: 'Report only rule breaks', text: 'Insults, discrimination, personal data, spam or text not about you. Talentmon checks the text against these rules, not who is right.' },
                ]}
              />
              <ShotPanel
                tall
                width={460}
                figure={
                  <Figure
                    src="/help/reputation.webp"
                    alt="Reputation tab with overall score and ratings"
                    caption="Your ratings on the Reputation tab."
                    onZoom={setZoomed}
                  />
                }
              >
                <HeadTitle icon="Star">Your reviews on the Reputation tab</HeadTitle>
                <Path>Company profile → Reputation</Path>
                <p className={c.p}>Here you’ll find:</p>
                <ReputationList />
                <p className={c.p}>
                  The same ratings appear on your public company profile, which candidates look at before they reply.
                </p>
                <Callout tone="gold" icon="Lightbulb" title="How to keep a good score">
                  Reply quickly, give candidates clear feedback, and always offer at least the salary from their profile.
                </Callout>
              </ShotPanel>
            </section>

            {/* ===== 9. Contact support ===== */}
            <section id="support" className={c.section}>
              <SectionHead
                num={9}
                icon="LifeBuoy"
                eyebrow="We’re here"
                title="Contact support"
                subtitle="Something doesn’t work, a payment went wrong, or you can’t find an answer here? Write to us."
              />
              <ContactSupport side="COMPANY" />
            </section>

            {/* ===== 10. Terms and policies ===== */}
            <section id="legal" className={c.section}>
              <SectionHead
                num={10}
                icon="Scale"
                eyebrow="Legal"
                title="Terms and policies"
                subtitle="The rules of Talentmon, how we look after your data, and refunds."
              />
              <LegalCards docs={COMPANY_LEGAL} />
            </section>

            {/* ===== Ideas ===== */}
            <section className={c.ideas}>
              <span className={c.ideasIcon}><Icon name="Lightbulb" size={26} /></span>
              <div className={c.ideasText}>
                <h2>Have an idea for Talentmon?</h2>
                <p>
                  Post it on Your suggestions in the profile menu. Other companies can vote on it, and our team tells you
                  what happens to it.
                </p>
              </div>
              <Link className={c.ideasBtn} to="/suggestions">
                <Icon name="Lightbulb" size={17} />
                Your suggestions
              </Link>
            </section>
          </div>
        </div>
      </main>

      {/* ===== Screenshot lightbox ===== */}
      <Lightbox zoomed={zoomed} onClose={() => setZoomed(null)} />
    </div>
  );
};

export default CompanyHelp;
