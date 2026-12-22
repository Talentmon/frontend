import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import {
  Callout,
  Figure,
  Lightbox,
  Path,
  Points,
  SectionHead,
  Toc,
  addShotSizes,
  scrollToSection,
  useHelpPage,
} from 'pages/company/help/HelpParts';
import styles from 'pages/company/help/styles/help.module.scss';
import shell from 'styles/pageShell.module.scss';
import ContactSupport from './ContactSupport';
import support from './styles/support.module.scss';
import CANDIDATE_SHOT_SIZE from './shotSizes';

// The candidate guide behind "Help & support" in the profile menu (user, 2026-12-22):
// the company guide's look (/help), the candidate's pages, and Contact support at the end.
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

// The legal pages a candidate account is under (the Refund Policy is about credits, so companies only).
const LEGAL = [
  { href: '/terms-of-service', icon: 'ScrollText', title: 'Terms of Service', text: 'The rules for using Talentmon: your account, unlocks and the salary clause, reviews and suggestions.' },
  { href: '/privacy-policy', icon: 'ShieldCheck', title: 'Privacy Policy', text: 'What we collect and why, who we share it with, how long we keep it, and your rights.' },
];

const FLOW = [
  { target: 'cv', icon: 'FileText', title: 'Build your CV', text: 'Once, then keep it fresh' },
  { target: 'found', icon: 'Search', title: 'Get found', text: 'Companies search for you' },
  { target: 'anonymous', icon: 'LockOpen', title: 'Get unlocked', text: 'A company spends a credit' },
  { target: 'salary', icon: 'Handshake', title: 'Talk and get hired', text: 'They contact you directly' },
  { target: 'ratings', icon: 'Star', title: 'Rate the company', text: 'Anonymously' },
];

// What a company needs before your CV shows in its search (SearchGateNotice, backend search-ready.ts).
const SEARCH_MINIMUM = [
  { name: 'Basics', text: 'Name, position, city, country and phone' },
  { name: 'Work preferences', text: 'Work mode, job type, salary minimum and notice period' },
  { name: 'Summary', text: 'A few sentences about you' },
  { name: 'A language', text: 'At least one' },
  { name: 'A job', text: 'At least one, in Work experience' },
];

// The three statuses on My CV (candidate-profile/index.jsx).
const STATUSES = [
  { icon: 'Search', title: 'Actively looking', text: 'Open to all companies. You show in search, and companies see that you are looking.' },
  { icon: 'Inbox', title: 'Open to offers', text: 'Employed, but listening. You still show in search, with that status.' },
  { icon: 'Moon', title: 'Not interested', text: 'Hidden from search, and taken off every company’s Bookmarked. Companies that already unlocked you keep your CV.' },
];

// What a review rates (backend review-rules.ts), as the company guide lists it.
const RATING_CATEGORIES = [
  { name: 'Hiring process', text: 'Speed, clarity and fairness' },
  { name: 'Communication', text: 'Feedback and tone' },
  { name: 'Work culture', text: 'Team, values and atmosphere, as you saw them' },
  { name: 'Benefits', text: 'On top of the salary; skip it if they never told you' },
];

const CandidateHelp = () => {
  const { activeId, zoomed, setZoomed } = useHelpPage(SECTIONS);

  return (
    <div className={styles.page}>
      <main className={shell.narrow} style={{ paddingBottom: '80px' }}>
        {/* ===== Hero ===== */}
        <section className={styles.hero}>
          <span className={styles.heroEyebrow}>
            <Icon name="LifeBuoy" size={14} />
            Help & support
          </span>
          <h1>How Talentmon works for you</h1>
          <p className={styles.heroLead}>
            On Talentmon, companies come to <em>you</em>. No applications, no cover letters, no waiting to hear back.
          </p>
          <p className={styles.heroText}>
            You build your CV once. Companies search for the people they need and see your experience, skills, salary
            minimum and availability, but not who you are. When your profile looks right to them, they spend a credit
            to unlock it, see your name and contact details, and get in touch with you directly. By unlocking you, they
            accept the salary minimum you set, and you get to rate how they treated you.
          </p>

          <div className={styles.pillars}>
            <div className={styles.pillar}>
              <span className={styles.pillarIcon}><Icon name="EyeOff" size={20} /></span>
              <b>Anonymous until unlocked</b>
              <span>Your name, photo, contact details, employers and links stay hidden until a company unlocks you.</span>
            </div>
            <div className={styles.pillar}>
              <span className={styles.pillarIcon}><Icon name="Wallet" size={20} /></span>
              <b>Your salary minimum</b>
              <span>A company that unlocks you agrees not to offer you less than the minimum on your CV.</span>
            </div>
            <div className={styles.pillar}>
              <span className={styles.pillarIcon}><Icon name="UserX" size={20} /></span>
              <b>Hidden from your employer</b>
              <span>Your current employer never sees your profile, and you can hide it from any other company too.</span>
            </div>
          </div>
        </section>

        {/* ===== The flow in five steps ===== */}
        <nav className={styles.flow} aria-label="How it works">
          {FLOW.map((step, index) => (
            <button key={step.target} type="button" className={styles.flowStep} onClick={() => scrollToSection(step.target)}>
              <span className={styles.flowIcon}>
                <Icon name={step.icon} size={18} />
                <span className={styles.flowNum}>{index + 1}</span>
              </span>
              <span className={styles.flowText}>
                <b>{step.title}</b>
                <span>{step.text}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className={styles.layout}>
          <Toc sections={SECTIONS} activeId={activeId}>
            <button type="button" className={styles.tocSupport} onClick={() => scrollToSection('support')}>
              <Icon name="Mail" size={15} />
              Contact support
            </button>
          </Toc>

          <div className={styles.content}>
            {/* ===== 1. Your CV ===== */}
            <section id="cv" className={styles.section}>
              <SectionHead
                num={1}
                icon="FileText"
                eyebrow="Step 1"
                title="Build your CV"
                subtitle="It's the only thing companies see, so make it count."
              />
              <div className={styles.prose}>
                <p>
                  <b>My CV</b> shows your CV the way companies see it, with your status, your reach and your profile
                  strength beside it. To change anything, click <b>Edit profile</b>.
                </p>
              </div>
              <Figure
                src="/candidate-help/my-cv.webp"
                alt="My CV with the CV on the left and Your status, Your reach and Profile strength on the right"
                caption="My CV: your CV, and beside it your status, your reach and your profile strength."
                onZoom={setZoomed}
              />

              <div className={styles.subTitle}>The editor</div>
              <div className={styles.prose}>
                <p>
                  The editor has your sections on the left and a preview of your CV on the right. Open a section to fill
                  it in; each entry has its own form with <b>Done</b> and <b>Cancel</b>. Nothing reaches companies until
                  you click <b>Save and view</b>.
                </p>
              </div>
              <Figure
                src="/candidate-help/editor.webp"
                alt="The CV editor with the sections on the left and the CV preview on the right"
                caption="The editor: sections on the left, the preview on the right."
                onZoom={setZoomed}
              />
              <Points
                columns={2}
                items={[
                  { icon: 'UserRound', title: 'Basics and Work preferences', text: 'Always first: who you are, where you are, and how and for how much you want to work.' },
                  { icon: 'Layers', title: 'Add section', text: 'Experience, education, skills, languages, certificates, courses, awards, projects, interests and more, or a custom section with your own name and icon.' },
                  { icon: 'GripVertical', title: 'Your order', text: 'Drag a section by its six dots to move it. The summary stays right after Work preferences.' },
                  { icon: 'Ellipsis', title: 'The section menu', text: 'Rename, hide, move up or down, or delete a section. Undo brings a deleted one back.' },
                  { icon: 'Sparkles', title: 'Skills from your jobs', text: 'Skills you name in a job’s description are offered as tags, one click to add them.' },
                  { icon: 'LockOpen', title: 'Preview both ways', text: 'Switch the preview between Anonymous CV and Unlocked CV to see what a company sees before and after.' },
                ]}
              />
              <div className={`${styles.split} ${styles.splitCard}`}>
                <Figure
                  narrow
                  src="/candidate-help/add-section.webp"
                  alt="The Add section window with the kinds of sections you can add"
                  caption="Add section: pick what to add. You can rename, move or delete it later."
                  onZoom={setZoomed}
                />
                <div className={styles.stack}>
                  <Callout tone="info" icon="EyeOff" title="Hiding a section">
                    A hidden section stays in your editor but leaves your CV: companies never see it, and it doesn’t
                    count in their search. Hiding your summary, your only job or your only language takes your CV out
                    of search until you show it again.
                  </Callout>
                  <Callout tone="tip" icon="Save" title="Leaving with unsaved changes">
                    If you leave the editor before saving, Talentmon lists what you changed and asks whether to save it.
                    Changes you leave without saving are gone, and your CV stays as it was.
                  </Callout>
                </div>
              </div>

              <div className={styles.subTitle}>Profile strength</div>
              <div className={styles.split}>
                <div className={styles.prose}>
                  <p>
                    The ring on My CV shows how complete your CV is, in seven steps: basics, a job, three jobs,
                    education, three skills, a language, and a summary of 200 characters or more. Open it with the arrow
                    to see what’s missing, and click <b>Add</b> to go straight there.
                  </p>
                  <p>
                    A fuller CV matches more searches, because companies filter by skills, languages, certifications,
                    education and experience. Profile strength itself doesn’t move you up or down in their results.
                  </p>
                </div>
                <Figure
                  narrow
                  src="/candidate-help/strength.webp"
                  alt="Profile strength opened, with the steps that are done"
                  caption="Profile strength, opened with its arrow."
                  onZoom={setZoomed}
                />
              </div>
            </section>

            {/* ===== 2. Getting found ===== */}
            <section id="found" className={styles.section}>
              <SectionHead
                num={2}
                icon="Search"
                eyebrow="Step 2"
                title="Get found by companies"
                subtitle="Companies search, filter and shortlist. You don't apply anywhere."
              />
              <div className={styles.prose}>
                <p>
                  Companies describe the person they need with filters, such as position, city, skills, languages,
                  salary and experience, and see the candidates who match, best match first. Your CV shows in their
                  search once it has the minimum below.
                </p>
              </div>
              <div className={styles.filterGrid}>
                {SEARCH_MINIMUM.map((part) => (
                  <div key={part.name} className={styles.filterRow}>
                    <b>{part.name}</b>
                    <span>{part.text}</span>
                  </div>
                ))}
              </div>
              <div className={styles.prose}>
                <p>
                  Until then, My CV says <b>Companies can’t find you yet</b> above your CV, with the parts that are still
                  missing and <b>Complete your CV</b>.
                </p>
              </div>
              <Figure
                src="/candidate-help/search-gate.webp"
                alt="The notice Companies can't find you yet, with the parts that are done and missing"
                caption="Here the summary and a language are still missing."
                onZoom={setZoomed}
              />
              <div className={styles.prose}>
                <ul className={styles.bullets}>
                  <li>Companies search your headline and job titles for the position, and your skills, jobs and descriptions for skills, by whole words.</li>
                  <li>Anything you hide from your CV doesn’t count.</li>
                  <li>Your current employer, the companies you block and the employers you hide never find you (see Privacy and account).</li>
                </ul>
              </div>

              <div className={styles.subTitle}>Your reach</div>
              <div className={styles.split}>
                <div className={styles.prose}>
                  <p>The <b>Your reach</b> card on My CV counts the companies that took an interest in you:</p>
                  <ul className={styles.bullets}>
                    <li><b>Views</b>: companies that opened your CV from their search or their Bookmarked.</li>
                    <li><b>Unlocks</b>: companies that unlocked your profile.</li>
                    <li><b>Saved</b>: companies that saved you to their shortlist, even if they removed you later.</li>
                  </ul>
                  <p>
                    Each company counts once, however often it looked. Pick the period: the last 30 days, 6 months, year
                    or all time. Companies stay anonymous here, just like you; the ones that unlocked you are listed in
                    Settings → Unlock log.
                  </p>
                </div>
                <Figure
                  narrow
                  src="/candidate-help/reach.webp"
                  alt="The Your reach card with views, unlocks and saved"
                  caption="Your reach, with its period picker."
                  onZoom={setZoomed}
                />
              </div>
            </section>

            {/* ===== 3. Anonymous and unlocked ===== */}
            <section id="anonymous" className={styles.section}>
              <SectionHead
                num={3}
                icon="LockOpen"
                eyebrow="Step 3"
                title="Anonymous CV and Unlocked CV"
                subtitle="Companies see two versions of your CV: before and after they unlock you."
              />
              <div className={styles.prose}>
                <div className={styles.seeHide}>
                  <div className={styles.see}>
                    <span className={styles.seeHead}><Icon name="Eye" size={15} />Anonymous CV, before the unlock</span>
                    Your position, years of experience, location, status, work preferences and salary minimum, your
                    summary, and every section of your CV, without the names of your employers.
                  </div>
                  <div className={styles.hide}>
                    <span className={styles.seeHead}><Icon name="EyeOff" size={15} />Only in the Unlocked CV</span>
                    Your name, photo, phone, email and LinkedIn, the names of your employers, and your websites and
                    links.
                  </div>
                </div>
                <p>
                  Use the <b>Anonymous CV / Unlocked CV</b> switch at the top of My CV (and in the editor’s preview) to see
                  your CV exactly as companies do.
                </p>
              </div>
              <Figure
                src="/candidate-help/anonymous-cv.webp"
                alt="My CV switched to Anonymous CV, with the name, contacts and employers hidden"
                caption="Anonymous CV: what a company sees before it unlocks you."
                onZoom={setZoomed}
              />
              <div className={styles.subTitle}>When a company unlocks you</div>
              <ul className={styles.checks}>
                <li><Icon name="Check" size={15} /><span>The company spends one credit and sees your Unlocked CV, with your contact details.</span></li>
                <li><Icon name="Check" size={15} /><span>Your bell tells you which company unlocked you, and it appears in My ratings.</span></li>
                <li><Icon name="Check" size={15} /><span>The company contacts you directly, by email, phone or LinkedIn. Talentmon doesn’t sit in between.</span></li>
                <li><Icon name="Check" size={15} /><span>The company keeps the CV as it was at the unlock, even if you change or delete yours later.</span></li>
              </ul>
            </section>

            {/* ===== 4. Your status ===== */}
            <section id="status" className={styles.section}>
              <SectionHead
                num={4}
                icon="Radar"
                eyebrow="Good to know"
                title="Your status"
                subtitle="Tell companies how open you are, and stay invisible to your employer."
              />
              <div className={styles.split}>
                <div className={styles.stack}>
                  <Points items={STATUSES} />
                  <div className={styles.prose}>
                    <p>
                      Under the status, type your <b>current employer</b>. Recruiters at that company never see your
                      profile, whatever your status. Settings → Privacy & visibility lists it too, with any other
                      employers you hide from.
                    </p>
                    <Path>My CV → Your status</Path>
                  </div>
                </div>
                <Figure
                  narrow
                  src="/candidate-help/status.webp"
                  alt="The Your status card with the three statuses and the current employer"
                  caption="Your status and your current employer."
                  onZoom={setZoomed}
                />
              </div>
            </section>

            {/* ===== 5. Salary ===== */}
            <section id="salary" className={styles.section}>
              <SectionHead
                num={5}
                icon="Wallet"
                eyebrow="Step 4"
                title="Your salary minimum"
                subtitle="The lowest salary you'd accept, and a promise from every company that unlocks you."
              />
              <div className={styles.prose}>
                <p>
                  In <b>Work preferences</b>, give your salary minimum per month or per year, both <b>net</b> and{' '}
                  <b>gross</b>, in your own currency, and how many salaries a year you get (12, 13 or 14). Companies
                  see it the way they work, for example gross per year, and always in your currency.
                </p>
              </div>
              <Callout tone="gold" icon="Scale" title="The salary clause">
                To unlock you, a company has to accept that <b>your salary minimum is the lowest it will offer you</b>.
                The amounts are kept with the unlock, even if you change your minimum later. If your net and gross
                don’t match, an offer of at least the gross amount meets the clause. When you rate the company, you say
                whether it kept to it.
              </Callout>
              <div className={styles.subTitle}>Talking to companies</div>
              <div className={styles.prose}>
                <p>
                  Everything after the unlock happens between you and the company: calls, interviews, offers. The
                  company tracks its side on Talentmon (contacted, interviewed, hired), and marking you <b>Hired</b> lets
                  you rate it straight away.
                </p>
              </div>
            </section>

            {/* ===== 6. Companies ===== */}
            <section id="companies" className={styles.section}>
              <SectionHead
                num={6}
                icon="Building2"
                eyebrow="Good to know"
                title="Companies on Talentmon"
                subtitle="See who is hiring here and how they treat candidates."
              />
              <div className={styles.prose}>
                <p>
                  <b>Companies</b> in the top bar lists every company looking for people on Talentmon. Any of them could
                  find your profile, except the one you work for.
                </p>
              </div>
              <Figure
                src="/candidate-help/companies.webp"
                alt="The Companies page with search, filters and company cards"
                caption="Companies: search, filters, and each company's rating."
                onZoom={setZoomed}
              />
              <Points
                columns={2}
                items={[
                  { icon: 'Search', title: 'Search and filters', text: 'Search by name and filter by location, industry, rating and how often the company honored candidates’ salary minimums.' },
                  { icon: 'Star', title: 'On each card', text: 'The company rating, the number of reviews, how many candidates recommend it and how often it honored the salary minimum.' },
                  { icon: 'Building2', title: 'Company page', text: 'About: what the company does, how it works and its benefits. Reputation: its ratings and every review.' },
                  { icon: 'MessageSquareReply', title: 'Reviews', text: 'Written by candidates the company unlocked, anonymously. The company can reply once to each.' },
                ]}
              />
              <Figure
                src="/candidate-help/company-details.webp"
                alt="A company's page with its details and rating"
                caption="A company's page."
                onZoom={setZoomed}
              />
            </section>

            {/* ===== 7. My ratings ===== */}
            <section id="ratings" className={styles.section}>
              <SectionHead
                num={7}
                icon="Star"
                eyebrow="Step 5"
                title="Rate the companies that unlocked you"
                subtitle="Anonymously, so other candidates know what to expect."
              />
              <div className={styles.prose}>
                <p>
                  Every company that unlocks you shows up in <b>My ratings</b>. You can rate it from <b>30 days after
                  the unlock</b>, or at once when it marks you hired, for six months. <b>Coming up</b> shows the date
                  for each company, <b>To rate</b> the ones you can rate now.
                </p>
              </div>
              <Figure
                src="/candidate-help/my-ratings.webp"
                alt="My ratings with the companies to rate and the reviews written"
                caption="My ratings: the companies to rate, the ones coming up and your reviews."
                onZoom={setZoomed}
              />
              <div className={styles.repGrid}>
                <div className={styles.repCard}>
                  <span className={styles.repIcon}><Icon name="Phone" size={18} /></span>
                  <b>Did they contact you?</b>
                  <p>
                    The form asks first. If they didn’t, choose <b>Not contacted</b>: nothing is published, and you can
                    still rate them later if they get in touch.
                  </p>
                </div>
                <div className={styles.repCard}>
                  <span className={styles.repIcon}><Icon name="Star" size={18} /></span>
                  <b>What you rate</b>
                  <ul className={styles.repCats}>
                    {RATING_CATEGORIES.map((cat) => (
                      <li key={cat.name}><b>{cat.name}</b><span>{cat.text}</span></li>
                    ))}
                  </ul>
                  <p>Plus whether you’d recommend them, and a comment if you like.</p>
                </div>
                <div className={`${styles.repCard} ${styles.repCardGold}`}>
                  <span className={styles.repIcon}><Icon name="ShieldCheck" size={18} /></span>
                  <b>Was your minimum honored?</b>
                  <p>
                    If the company offered you less than your salary minimum, its overall rating from you can’t go above
                    3, however good the rest was.
                  </p>
                </div>
                <div className={styles.repCard}>
                  <span className={styles.repIcon}><Icon name="Lock" size={18} /></span>
                  <b>Anonymous</b>
                  <p>Companies and candidates see your stars and comment, never who wrote them.</p>
                </div>
                <div className={styles.repCard}>
                  <span className={styles.repIcon}><Icon name="Reply" size={18} /></span>
                  <b>One reply each</b>
                  <p>The company can reply once, signed as the company, and you can answer that reply once.</p>
                </div>
                <div className={styles.repCard}>
                  <span className={styles.repIcon}><Icon name="CalendarClock" size={18} /></span>
                  <b>Changing your review</b>
                  <p>
                    Fix it freely for 48 hours, or until the company replies; after that, update it once a year. If you
                    get hired later, you can update it at once.
                  </p>
                </div>
              </div>
              <div className={styles.split}>
                <div className={styles.prose}>
                  <p>
                    One review per company. Talentmon removes a review only when it breaks the rules: insults,
                    discrimination, personal data, spam or text that isn’t about the company. A removed review can be
                    rewritten once.
                  </p>
                  <Callout tone="tip" icon="Lightbulb" title="A useful review">
                    Say what happened: how fast they answered, how the interviews went, what they offered. Other
                    candidates read it before they reply to that company.
                  </Callout>
                </div>
                <Figure
                  narrow
                  src="/candidate-help/rating-form.webp"
                  alt="The form for rating a company"
                  caption="Rating a company."
                  onZoom={setZoomed}
                />
              </div>
            </section>

            {/* ===== 8. Privacy and account ===== */}
            <section id="privacy" className={styles.section}>
              <SectionHead
                num={8}
                icon="Shield"
                eyebrow="Good to know"
                title="Privacy and your account"
                subtitle="Decide who can find you, and look after your login."
              />
              <div className={styles.split}>
                <div className={styles.prose}>
                  <Path>Profile menu → Settings → Privacy & visibility</Path>
                  <ul className={styles.bullets}>
                    <li>
                      <b>Blocked companies</b>: pick any company and it can never find you in search, save you or unlock
                      you. A company that unlocked you before keeps your CV.
                    </li>
                    <li>
                      <b>Current employers you’re hiding from</b>: your current employer from My CV is always here. Add
                      other employers by name, for example a company’s other brands.
                    </li>
                    <li><b>Unlock log</b>: every company that unlocked you, and when.</li>
                  </ul>
                </div>
                <Figure
                  narrow
                  src="/candidate-help/privacy.webp"
                  alt="Privacy & visibility with blocked companies, hidden employers and the unlock log"
                  caption="Privacy & visibility in Settings."
                  onZoom={setZoomed}
                />
              </div>
              <div className={styles.subTitle}>Your account</div>
              <Points
                columns={2}
                items={[
                  { icon: 'Mail', title: 'Login email', text: 'Change it in Account settings: we send a code to the new address to confirm it.' },
                  { icon: 'KeyRound', title: 'Password and devices', text: 'Change your password, see where you’re signed in, sign out of other devices and check your last sign-ins.' },
                  { icon: 'CirclePause', title: 'Pause account', text: 'The same as Not interested: you leave search until you pick another status.' },
                  { icon: 'Trash2', title: 'Delete account', text: 'Deletes your CV and your account. Companies that unlocked you keep the CV they got; your reviews stay, anonymous.' },
                ]}
              />
            </section>

            {/* ===== 9. Contact support ===== */}
            <section id="support" className={styles.section}>
              <SectionHead
                num={9}
                icon="LifeBuoy"
                eyebrow="We're here"
                title="Contact support"
                subtitle="Something doesn't work, or you can't find an answer here? Write to us."
              />
              <ContactSupport />
            </section>

            {/* ===== 10. Terms and privacy ===== */}
            <section id="legal" className={styles.section}>
              <SectionHead
                num={10}
                icon="Scale"
                eyebrow="Legal"
                title="Terms and privacy"
                subtitle="The rules of Talentmon and how we look after your data."
              />
              <div className={support.legalGrid}>
                {LEGAL.map((doc) => (
                  <a key={doc.href} className={support.legalCard} href={doc.href} target="_blank" rel="noopener noreferrer">
                    <span className={support.legalIcon}><Icon name={doc.icon} size={20} /></span>
                    <span className={support.legalText}>
                      <b>{doc.title}</b>
                      <span>{doc.text}</span>
                    </span>
                    <Icon name="ArrowUpRight" size={18} className={support.legalArrow} />
                  </a>
                ))}
              </div>
            </section>

            {/* ===== Ideas and legal ===== */}
            <section className={styles.support}>
              <span className={styles.supportIcon}><Icon name="Lightbulb" size={26} /></span>
              <div className={styles.supportText}>
                <h2>Have an idea for Talentmon?</h2>
                <p>
                  Post it on Your suggestions in the profile menu. Other candidates can vote on it, and our team tells you
                  what happens to it.
                </p>
              </div>
              <Link className={styles.supportBtn} to="/candidate-suggestions">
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
