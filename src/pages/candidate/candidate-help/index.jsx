import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import { CellRows, CellStack, CreamPanel, HeadTitle, Panel, PanelNote, PanelTop, ShotPanel } from 'pages/company/help/HelpPanels';
import { Figure, Lightbox, Toc, addShotSizes, scrollToSection, useHelpPage } from 'pages/company/help/HelpParts';
import helpStyles from 'pages/company/help/styles/help.module.scss';
import { CANDIDATE_LEGAL } from 'pages/landing/legal/legalSummaries';
import ContactSupport from './ContactSupport';
import CANDIDATE_SHOT_SIZE, { MODAL_RADIUS } from './shotSizes';
import { LegalCards, Path, SectionHead, StepRow, TextSteps } from './CandidateHelpParts';
import { CreamNote, CvVersions, HiringTrack, SalaryForm, StrengthSteps } from './GuideDrawings';
import { ChangeWindow, RatingForm, RatingWindow, UsefulReview } from './RatingParts';
import c from './styles/candidateHelp.module.scss';

// The candidate guide behind "Help & support" in the profile menu (user, 2026-12-22),
// laid out per the CandHelp1-3 mockups (2026-12-24) in the app's own fonts and sizes.
// The screenshots and "On this page" stay as they were (shared with the company /help).
// Screenshots live in public/candidate-help and are made with scripts/candidate-help-screenshots.mjs.
addShotSizes(CANDIDATE_SHOT_SIZE);

const SECTIONS = [
  { id: 'cv', label: 'Your CV', icon: 'FileText' },
  { id: 'found', label: 'Getting found', icon: 'Search' },
  { id: 'anonymous', label: 'Anonymous and unlocked', icon: 'LockOpen' },
  { id: 'status', label: 'Your status', icon: 'Radar' },
  { id: 'salary', label: 'Your salary minimum', icon: 'Wallet' },
  { id: 'companies', label: 'Companies', icon: 'Building2' },
  { id: 'ratings', label: 'My ratings', icon: 'Star' },
  { id: 'privacy', label: 'Privacy and account', icon: 'Shield' },
  { id: 'support', label: 'Contact support', icon: 'LifeBuoy' },
  { id: 'legal', label: 'Terms and privacy', icon: 'Scale' },
];

const FLOW = [
  { target: 'cv', icon: 'FileText', title: 'Build your CV', text: 'Once, then keep it fresh' },
  { target: 'found', icon: 'Search', title: 'Get found', text: 'Companies search for you' },
  { target: 'anonymous', icon: 'LockOpen', title: 'Get unlocked', text: 'A company spends a credit' },
  { target: 'salary', icon: 'MessageSquare', title: 'Talk and get hired', text: 'They contact you directly' },
  { target: 'ratings', icon: 'Star', title: 'Rate the company', text: 'Anonymously' },
];

// What a company needs before your CV shows in its search (SearchGateNotice, backend search-ready.ts).
const SEARCH_MINIMUM = [
  { icon: 'UserRound', title: 'Basics', text: 'Name, position, city, country and phone' },
  { icon: 'SlidersHorizontal', title: 'Work preferences', text: 'Work mode, job type, salary minimum and notice period' },
  { icon: 'AlignLeft', title: 'Summary', text: 'A few sentences about you' },
  { icon: 'Languages', title: 'A language', text: 'At least one' },
  { icon: 'BriefcaseBusiness', title: 'A job', text: 'At least one, in Work experience' },
];

// The three statuses on My CV (candidate-profile/index.jsx).
const STATUSES = [
  { icon: 'Search', tone: 'green', title: 'Actively looking', text: 'Open to all companies. You show in search, and companies see that you are looking.' },
  { icon: 'Inbox', title: 'Open to offers', text: 'Employed, but listening. You still show in search, with that status.' },
  { icon: 'Moon', tone: 'grey', title: 'Not interested', text: 'Hidden from search, and taken off every company’s Bookmarked. Companies that already unlocked you keep your CV.' },
];

const AFTER_RATING = [
  { icon: 'Lock', title: 'Anonymous', text: 'Companies and candidates see your stars and comment, never who wrote them.' },
  { icon: 'Reply', title: 'One reply each', text: 'The company can reply once, signed as the company, and you can answer that reply once. If the reply breaks a rule, you can report it to Talentmon.' },
  {
    icon: 'FileClock',
    title: 'Changing your review',
    text: 'Fix it freely for 48 hours, or until the company replies; after that, update it once a year. If you get hired later, you can update it at once.',
    extra: <ChangeWindow />,
  },
];

const CandidateHelp = () => {
  const { activeId, zoomed, setZoomed } = useHelpPage(SECTIONS);

  return (
    <div className={c.page}>
      <main className={c.shell}>
        {/* ===== Hero ===== */}
        <section className={c.hero}>
          <div className={c.heroCopy}>
            <span className={c.heroEyebrow}>
              <Icon name="CircleHelp" size={14} />
              Help & support
            </span>
            <h1>How Talentmon works for you</h1>
            <p className={c.heroLead}>
              On Talentmon, companies come to <em>you</em>. No applications, no cover letters, no waiting to hear back.
            </p>
            <p className={c.heroText}>
              You build your CV once. Companies search for the people they need and see your experience, skills, salary
              minimum and availability, but not who you are. When your profile looks right to them, they spend a credit
              to unlock it, see your name and contact details, and get in touch with you directly. By unlocking you, they
              accept the salary minimum you set, and you get to rate how they treated you.
            </p>
          </div>

          <div className={c.pillars}>
            <div className={c.pillar}>
              <span className={c.pillarHead}>
                <span className={c.pillarIcon}><Icon name="EyeOff" size={18} /></span>
                <b>Anonymous until unlocked</b>
              </span>
              <span>Your name, photo, contact details, employers and links stay hidden until a company unlocks you.</span>
            </div>
            <div className={c.pillar}>
              <span className={c.pillarHead}>
                <span className={c.pillarIcon}><Icon name="Wallet" size={18} /></span>
                <b>Your salary minimum</b>
              </span>
              <span>A company that unlocks you agrees not to offer you less than the minimum on your CV.</span>
            </div>
            <div className={c.pillar}>
              <span className={c.pillarHead}>
                <span className={c.pillarIcon}><Icon name="UserX" size={18} /></span>
                <b>Hidden from your employer</b>
              </span>
              <span>Your current employer never sees your profile, and you can hide it from any other company too.</span>
            </div>
          </div>
        </section>

        {/* ===== The flow in five steps ===== */}
        <StepRow flow steps={FLOW} onPick={scrollToSection} label="How it works" />

        <div className={c.layout}>
          <Toc sections={SECTIONS} activeId={activeId}>
            <button type="button" className={helpStyles.tocSupport} onClick={() => scrollToSection('support')}>
              <Icon name="Mail" size={15} />
              Contact support
            </button>
          </Toc>

          <div className={c.content}>
            {/* ===== 1. Your CV ===== */}
            <section id="cv" className={c.section}>
              <SectionHead
                num={1}
                icon="FileText"
                eyebrow="Step 1"
                title="Build your CV"
                subtitle="It’s the only thing companies see, so make it count."
              />
              <p className={c.p}>
                <b>My CV</b> shows your CV the way companies see it, with your status, your reach and your profile
                strength beside it. To change anything, click <b>Edit profile</b>.
              </p>
              <Figure
                src="/candidate-help/my-cv.webp"
                alt="My CV with the CV on the left and Your status, Your reach and Profile strength on the right"
                caption="My CV: your CV, and beside it your status, your reach and your profile strength."
                onZoom={setZoomed}
              />

              <Panel>
                <PanelTop>
                  <HeadTitle icon="PenLine">The editor</HeadTitle>
                  <p className={c.p}>
                    The editor has your sections on the left and a preview of your CV on the right. Open a section to fill
                    it in; each entry has its own form with <b>Done</b> and <b>Cancel</b>. Nothing reaches companies until
                    you click <b>Save and view</b>.
                  </p>
                  <Figure
                    src="/candidate-help/editor.webp"
                    alt="The CV editor with the sections on the left and the CV preview on the right"
                    caption="The editor: sections on the left, the preview on the right."
                    onZoom={setZoomed}
                  />
                </PanelTop>
                <CellRows
                  divided
                  rows={[
                    [
                      { icon: 'UserRound', title: 'Basics and Work preferences', text: 'Always first: who you are, where you are, and how and for how much you want to work.' },
                      { icon: 'Layers', title: 'Add section', text: 'Experience, education, skills, languages, certificates, courses, awards, projects, interests and more, or a custom section with your own name and icon.' },
                      { icon: 'GripVertical', title: 'Your order', text: 'Drag a section by its six dots to move it. The summary stays right after Work preferences.' },
                    ],
                    [
                      { icon: 'Ellipsis', title: 'The section menu', text: 'Rename, hide, move up or down, or delete a section.' },
                      { icon: 'Sparkle', title: 'Skills from your jobs', text: 'Skills you name in a job’s description are offered as tags, one click to add them.' },
                      { icon: 'LockOpen', title: 'Preview both ways', text: 'Switch the preview between Anonymous CV and Unlocked CV to see what a company sees before and after.' },
                    ],
                  ]}
                />
              </Panel>

              <ShotPanel
                figureFirst
                half
                bare
                width={460}
                pad={22}
                foot={
                  <CellRows
                    divided
                    rows={[[
                      { icon: 'Save', title: 'Leaving with unsaved changes', text: 'If you leave the editor before saving, Talentmon lists what you changed and asks whether to save it. Changes you leave without saving are gone, and your CV stays as it was.' },
                    ]]}
                  />
                }
                figure={
                  <Figure
                    src="/candidate-help/add-section.webp"
                    alt="The Add section window with the kinds of sections you can add"
                    caption="Add section: pick what to add. You can rename, move or delete it later."
                    radius={MODAL_RADIUS}
                    onZoom={setZoomed}
                  />
                }
              >
                <CellStack
                  fill
                  items={[
                    { icon: 'EyeOff', title: 'Hiding a section', text: 'A hidden section stays in your editor but leaves your CV: companies never see it, and it doesn’t count in their search. Hiding your summary, your only job or your only language takes your CV out of search until you show it again.' },
                    { icon: 'Undo2', title: 'Deleted by mistake', text: 'After you delete an entry or a section, you have 10 seconds to click Undo at the bottom of the screen. After that, you can still get it back if you haven’t saved yet: click Back to profile, then Discard. This also discards all your other unsaved changes.' },
                  ]}
                />
              </ShotPanel>

              <ShotPanel
                width={340}
                pad={22}
                figure={
                  <Figure
                    src="/candidate-help/strength.webp"
                    alt="Profile strength opened, with the steps that are done"
                    caption="Profile strength, opened with its arrow."
                    onZoom={setZoomed}
                  />
                }
              >
                <HeadTitle icon="Star">Profile strength</HeadTitle>
                <p className={c.p}>
                  The ring on My CV shows how complete your CV is, in seven steps: basics, a job, three jobs, education,
                  three skills, a language, and a summary of 200 characters or more. Open it with the arrow to see what’s
                  missing, and click <b>Add</b> to go straight there.
                </p>
                <StrengthSteps />
                <CreamNote icon="Search">
                  A fuller CV matches more searches, because companies filter by skills, languages, certifications,
                  education and experience. Profile strength itself doesn’t move you up or down in their results.
                </CreamNote>
              </ShotPanel>
            </section>

            {/* ===== 2. Getting found ===== */}
            <section id="found" className={c.section}>
              <SectionHead
                num={2}
                icon="Search"
                eyebrow="Step 2"
                title="Get found by companies"
                subtitle="Companies search, filter and shortlist. You don’t apply anywhere."
              />
              <p className={c.p}>
                Companies describe the person they need with filters, such as position, city, skills, languages, salary
                and experience, and see the candidates who match, best match first. Your CV shows in their search once it
                has the minimum below.
              </p>
              <StepRow steps={SEARCH_MINIMUM} label="What your CV needs before companies can find it" />

              <Panel>
                <PanelTop>
                  <HeadTitle icon="EyeOff">Not in search yet</HeadTitle>
                  <p className={c.p}>
                    Until then, My CV says <b>Companies can’t find you yet</b> above your CV, with the parts that are
                    still missing and <b>Complete your CV</b>.
                  </p>
                  <Figure
                    src="/candidate-help/search-gate.webp"
                    alt="The notice Companies can't find you yet, with the parts that are done and missing"
                    caption="Here the summary and a language are still missing."
                    onZoom={setZoomed}
                  />
                </PanelTop>
                <CellRows
                  divided
                  rows={[[
                    { icon: 'Search', title: 'Whole words', text: 'Companies search your headline and job titles for the position, and your skills, jobs and descriptions for skills, by whole words.' },
                    { icon: 'EyeOff', title: 'Hidden doesn’t count', text: 'Anything you hide from your CV doesn’t count.' },
                    { icon: 'ShieldCheck', title: 'Never found by', text: 'Your current employer, the companies you block and the employers you hide never find you (see Privacy and account).' },
                  ]]}
                />
              </Panel>

              <ShotPanel
                width={380}
                pad={28}
                figure={
                  <Figure
                    src="/candidate-help/reach.webp"
                    alt="The Your reach card with views, unlocks and saved"
                    caption="Your reach, with its period picker."
                    onZoom={setZoomed}
                  />
                }
                foot={
                  <>
                    <CellRows
                      divided
                      rows={[[
                        { icon: 'Eye', title: 'Views', text: 'Companies that opened your CV from their search or their Bookmarked.' },
                        { icon: 'LockOpen', title: 'Unlocks', text: 'Companies that unlocked your profile.' },
                        { icon: 'Bookmark', title: 'Saved', text: 'Companies that saved you to their shortlist, even if they removed you later.' },
                      ]]}
                    />
                    <PanelNote icon="Calendar">
                      Each company counts once, however often it looked. Pick the period: the last 30 days, 6 months, year
                      or all time. Companies stay anonymous here, just like you; the ones that unlocked you are listed in
                      Settings → Unlock log.
                    </PanelNote>
                  </>
                }
              >
                <HeadTitle icon="ChartNoAxesColumn">Your reach</HeadTitle>
                <p className={c.p}>The <b>Your reach</b> card on My CV counts the companies that took an interest in you:</p>
              </ShotPanel>
            </section>

            {/* ===== 3. Anonymous and unlocked ===== */}
            <section id="anonymous" className={c.section}>
              <SectionHead
                num={3}
                icon="Lock"
                eyebrow="Step 3"
                title="Anonymous CV and Unlocked CV"
                subtitle="Companies see two versions of your CV: before and after they unlock you."
              />
              <CvVersions />

              <Panel>
                <PanelTop>
                  <HeadTitle icon="Eye">See what companies see</HeadTitle>
                  <p className={c.p}>
                    Use the <b>Anonymous CV / Unlocked CV</b> switch at the top of My CV (and in the editor’s preview) to
                    see your CV exactly as companies do.
                  </p>
                  <Figure
                    src="/candidate-help/anonymous-cv.webp"
                    alt="My CV switched to Anonymous CV, with the name, contacts and employers hidden"
                    caption="Anonymous CV: what a company sees before it unlocks you."
                    onZoom={setZoomed}
                  />
                </PanelTop>
              </Panel>

              <Panel>
                <PanelTop slim><HeadTitle icon="LockOpen">When a company unlocks you</HeadTitle></PanelTop>
                <TextSteps
                  bare
                  label="When a company unlocks you"
                  steps={[
                    { icon: 'Coins', text: 'The company spends one credit and sees your Unlocked CV, with your contact details.' },
                    { icon: 'Bell', text: 'Your bell tells you which company unlocked you, and it appears in My ratings.' },
                    { icon: 'Mail', text: 'The company contacts you directly, by email, phone or LinkedIn. Talentmon doesn’t sit in between.' },
                  ]}
                />
                <PanelNote icon="FileText">
                  The company keeps the CV as it was at the unlock, even if you change or delete yours later.
                </PanelNote>
              </Panel>
            </section>

            {/* ===== 4. Your status ===== */}
            <section id="status" className={c.section}>
              <SectionHead
                num={4}
                icon="Lightbulb"
                eyebrow="Good to know"
                title="Your status"
                subtitle="Tell companies how open you are, and stay invisible to your employer."
              />
              <ShotPanel
                bare
                width={420}
                pad={28}
                figure={
                  <Figure
                    src="/candidate-help/status.webp"
                    alt="The Your status card with the three statuses and the current employer"
                    caption="Your status and your current employer."
                    onZoom={setZoomed}
                  />
                }
                foot={
                  <CellRows
                    divided
                    rows={[[
                      {
                        icon: 'Building2',
                        title: 'Your current employer',
                        aside: <Path>My CV → Your status</Path>,
                        text: <>Under the status, pick your <b>current employer</b> from the companies on Talentmon. Recruiters there never see your profile, whatever your status. If it isn’t on the list, type its name and check again later. Settings → Privacy & visibility lists it too, with any other employers you hide from.</>,
                      },
                    ]]}
                  />
                }
              >
                <CellStack fill items={STATUSES} />
              </ShotPanel>
            </section>

            {/* ===== 5. Salary ===== */}
            <section id="salary" className={c.section}>
              <SectionHead
                num={5}
                icon="Wallet"
                eyebrow="Step 4"
                title="Your salary minimum"
                subtitle="The lowest salary you’d accept, and a promise from every company that unlocks you."
              />
              <CreamPanel even drawing={<SalaryForm />}>
                <p className={c.p}>
                  In <b>Work preferences</b>, give your salary minimum per month or per year, both <b>net</b> and{' '}
                  <b>gross</b>, in your own currency, and how many salaries a year you get (12, 13 or 14). Companies see
                  it the way they work, for example gross per year, and always in your currency.
                </p>
              </CreamPanel>

              <Panel>
                <PanelTop slim cream>
                  <HeadTitle icon="Coins" tone="white">The salary clause</HeadTitle>
                  <p className={c.p}>
                    To unlock you, a company has to accept that <b>your salary minimum is the lowest it will offer
                    you</b>.
                  </p>
                </PanelTop>
                <CellRows
                  rows={[[
                    { icon: 'Lock', title: 'Kept with the unlock', text: 'The amounts are kept with the unlock, even if you change your minimum later.' },
                    { icon: 'Scale', title: 'Net and gross', text: 'If your net and gross don’t match, an offer of at least the gross amount meets the clause.' },
                    { icon: 'Star', title: 'You have the say', text: 'When you rate the company, you say whether it kept to it.' },
                  ]]}
                />
              </Panel>

              <CreamPanel even drawing={<HiringTrack />}>
                <HeadTitle icon="MessageSquare">Talking to companies</HeadTitle>
                <p className={c.p}>
                  Everything after the unlock happens between you and the company: calls, interviews, offers. The company
                  tracks its side on Talentmon (contacted, interviewed, hired), and marking you <b>Hired</b> lets you rate
                  it straight away.
                </p>
              </CreamPanel>
            </section>

            {/* ===== 6. Companies ===== */}
            <section id="companies" className={c.section}>
              <SectionHead
                num={6}
                icon="Building2"
                eyebrow="Good to know"
                title="Companies on Talentmon"
                subtitle="See who is hiring here and how they treat candidates."
              />
              <Panel>
                <PanelTop slim>
                  <p className={c.p}>
                    <b>Companies</b> in the top bar lists every company looking for people on Talentmon. Any of them could
                    find your profile, except the one you work for.
                  </p>
                  <Figure
                    src="/candidate-help/companies.webp"
                    alt="The Companies page with search, filters and company cards"
                    caption="Companies: search, filters, and each company’s rating."
                    onZoom={setZoomed}
                  />
                </PanelTop>
                <CellRows
                  divided
                  rows={[[
                    { icon: 'Search', title: 'Search and filters', text: 'Search by name and filter by location, industry, rating and how often the company honored candidates’ salary minimums.' },
                    { icon: 'Star', title: 'On each card', text: 'The company rating, the number of reviews, how many candidates recommend it and how often it honored the salary minimum.' },
                  ]]}
                />
              </Panel>
              <Panel>
                <PanelTop slim>
                  <Figure
                    src="/candidate-help/company-details.webp"
                    alt="A company's page with its details and rating"
                    caption="A company’s page."
                    onZoom={setZoomed}
                  />
                </PanelTop>
                <CellRows
                  divided
                  rows={[[
                    { icon: 'Building2', title: 'Company page', text: 'About: what the company does, how it works and its benefits. Reputation: its ratings and every review.' },
                    { icon: 'MessageSquare', title: 'Reviews', text: 'Written by candidates the company unlocked, anonymously. The company can reply once to each.' },
                  ]]}
                />
              </Panel>
            </section>

            {/* ===== 7. My ratings ===== */}
            <section id="ratings" className={c.section}>
              <SectionHead
                num={7}
                icon="Star"
                eyebrow="Step 5"
                title="Rate the companies that unlocked you"
                subtitle="Anonymously, so other candidates know what to expect."
              />
              <p className={c.p}>
                Every company that unlocks you shows up in <b>My ratings</b>. You can rate it from <b>30 days after the
                unlock</b>, or at once when it marks you hired, for six months. <b>Coming up</b> shows the date for each
                company, <b>To rate</b> the ones you can rate now.
              </p>
              <RatingWindow />
              <Figure
                src="/candidate-help/my-ratings.webp"
                alt="My ratings with the companies to rate and the reviews written"
                caption="My ratings: the companies to rate, the ones coming up and your reviews."
                onZoom={setZoomed}
              />
              <RatingForm />

              <ShotPanel
                bare
                width={420}
                pad={28}
                figure={
                  <Figure
                    src="/candidate-help/rating-form.webp"
                    alt="The form for rating a company"
                    caption="Rating a company."
                    radius={MODAL_RADIUS}
                    onZoom={setZoomed}
                  />
                }
                foot={
                  <PanelNote icon="Flag">
                    One review per company. Talentmon removes a review only when it breaks the rules: insults,
                    discrimination, personal data, spam or text that isn’t about the company. A removed review can be
                    rewritten once.
                  </PanelNote>
                }
              >
                <PanelTop slim><HeadTitle icon="Check">After you rate</HeadTitle></PanelTop>
                <CellStack divided fill items={AFTER_RATING} />
              </ShotPanel>
              <UsefulReview />
            </section>

            {/* ===== 8. Privacy and account ===== */}
            <section id="privacy" className={c.section}>
              <SectionHead
                num={8}
                icon="ShieldCheck"
                eyebrow="Good to know"
                title="Privacy and your account"
                subtitle="Decide who can find you, and look after your login."
              />
              <ShotPanel
                bare
                width={420}
                figure={
                  <Figure
                    src="/candidate-help/privacy.webp"
                    alt="Privacy & visibility with blocked companies, hidden employers and the unlock log"
                    caption="Privacy & visibility in Settings."
                    onZoom={setZoomed}
                  />
                }
              >
                <PanelTop slim>
                  <HeadTitle icon="EyeOff">Privacy & visibility</HeadTitle>
                  <Path>Profile menu → Settings → Privacy & visibility</Path>
                </PanelTop>
                <CellStack
                  divided
                  fill
                  items={[
                    { icon: 'Ban', title: 'Blocked companies', text: 'Pick any company and it can never find you in search, save you or unlock you. A company that unlocked you before keeps your CV.' },
                    { icon: 'Building2', title: 'Current employers you’re hiding from', text: 'Your current employer from My CV is always here. Add other employers by name, for example a company’s other brands.' },
                    { icon: 'FileText', title: 'Unlock log', text: 'Every company that unlocked you, and when.' },
                  ]}
                />
              </ShotPanel>

              <Panel>
                <PanelTop slim><HeadTitle icon="UserRound">Your account</HeadTitle></PanelTop>
                <CellRows
                  divided
                  rows={[
                    [
                      { icon: 'Mail', title: 'Login email', text: 'Change it in Account settings: we send a code to the new address to confirm it.' },
                      { icon: 'KeyRound', title: 'Password and devices', text: 'Change your password, see where you’re signed in, sign out of other devices and check your last sign-ins.' },
                    ],
                    [
                      { icon: 'Download', title: 'Download my data', text: 'One Excel file with your CV, contact details, settings, reviews, suggestions, messages to support and sign-ins.' },
                      { icon: 'CirclePause', title: 'Pause account', text: 'The same as Not interested: you leave search until you pick another status.' },
                      { icon: 'Trash2', title: 'Delete account', text: 'Deletes your CV and your account. Companies that unlocked you keep the CV they got; your reviews stay, anonymous.' },
                    ],
                  ]}
                />
              </Panel>
            </section>

            {/* ===== 9. Contact support ===== */}
            <section id="support" className={c.section}>
              <SectionHead
                num={9}
                icon="CircleHelp"
                eyebrow="We’re here"
                title="Contact support"
                subtitle="Something doesn’t work, or you can’t find an answer here? Write to us."
              />
              <ContactSupport />
            </section>

            {/* ===== 10. Terms and privacy ===== */}
            <section id="legal" className={c.section}>
              <SectionHead
                num={10}
                icon="Scale"
                eyebrow="Legal"
                title="Terms and privacy"
                subtitle="The rules of Talentmon and how we look after your data."
              />
              {/* The Refund Policy is about credits, so companies only. */}
              <LegalCards docs={CANDIDATE_LEGAL} />
            </section>

            {/* ===== Ideas ===== */}
            <section className={c.ideas}>
              <span className={c.ideasIcon}><Icon name="Lightbulb" size={26} /></span>
              <div className={c.ideasText}>
                <h2>Have an idea for Talentmon?</h2>
                <p>
                  Post it on Your suggestions in the profile menu. Other candidates can vote on it, and our team tells you
                  what happens to it.
                </p>
              </div>
              <Link className={c.ideasBtn} to="/candidate-suggestions">
                <Icon name="Lightbulb" size={17} />
                Your suggestions
              </Link>
            </section>
          </div>
        </div>
      </main>

      <Lightbox zoomed={zoomed} onClose={() => setZoomed(null)} />
    </div>
  );
};

export default CandidateHelp;
