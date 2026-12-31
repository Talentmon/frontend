import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import PublicScroll, { PUBLIC_SHELL } from 'components/ui/PublicScroll';
import PublicNavMenu from 'components/ui/PublicNavMenu';
import PageMeta from 'components/PageMeta';
import { STATUS_OPTIONS } from 'pages/candidate/candidate-profile/statusOptions';
import CollectingStrip from './CollectingStrip';
import { DemoCompanies, DemoCompanyProfile, DemoCv, DemoNotification, DemoRating, DemoUnlock } from './AppDemos';
import { EMILY } from './example';
import './styles.scss';

const SUPPORT_EMAIL = 'talentmon.app@gmail.com';

// The phone/tablet menu (below 961px, where the nav's own links hide).
const MENU_GROUPS = [
  [
    { label: 'How it works', href: '#how', icon: 'Search' },
    { label: 'Salary clause', href: '#salary', icon: 'Banknote' },
    { label: 'Your CV', href: '#cv', icon: 'FileText' },
    { label: 'Companies', href: '#companies', icon: 'Building2' },
    { label: 'What you get', href: '#get', icon: 'Check' },
  ],
  [
    { label: 'For companies', href: '/', icon: 'Building2' },
    { label: 'About', href: '/about', icon: 'Info' },
  ],
];

// Emily's card in the hero: My CV's sidebar (status, reach, profile strength) in this page's colours.
const REACH = [['38', 'Views'], ['5', 'Unlocks'], ['12', 'Saved']];
const STRENGTH = 85; // all but the summary, as the app counts it: 6 of 7 steps
const RING = 2 * Math.PI * 25;

const StatusIcon = ({ status }) => (
  <span className={`st-ic ${status.tone}`} aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{status.icon}</svg>
  </span>
);

const HeroCard = () => {
  const status = STATUS_OPTIONS.find((s) => s.key === 'open');
  return (
    <div className="profile-card">
      <div className="pc-top">
        <div className="pc-av" aria-hidden="true">{EMILY.initials}</div>
        <div>
          <div className="pc-name">{EMILY.name}</div>
          <div className="pc-role">{EMILY.role} · {EMILY.years} years</div>
        </div>
      </div>
      <div className="pc-status">
        <StatusIcon status={status} />
        <div className="pc-status-text"><b>{status.title}</b><span>{status.desc}</span></div>
        <span className="pc-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.2 4.2L19 7" /></svg></span>
      </div>
      <div className="pc-row"><b>Your reach</b><span className="pc-period">Last 30 days</span></div>
      <div className="pc-stats">
        {REACH.map(([n, label]) => <div className="pc-stat" key={label}><span className="n">{n}</span><span className="l">{label}</span></div>)}
      </div>
      <p className="pc-foot">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18" /><path d="M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.6A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4.4-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
        Companies stay anonymous, just like you.
      </p>
      <div className="pc-strength">
        <span className="pc-ring">
          <svg aria-hidden="true" viewBox="0 0 62 62">
            <circle className="track" cx="31" cy="31" r="25" />
            <circle className="value" cx="31" cy="31" r="25" strokeDasharray={`${(STRENGTH / 100) * RING} ${RING}`} transform="rotate(-90 31 31)" />
          </svg>
          <span>{STRENGTH}%</span>
        </span>
        <div><b>Profile strength</b><span className="pc-steps"><i>1 step left</i>6 of 7 steps</span></div>
      </div>
    </div>
  );
};

const ForCandidates = () => {
  const rootRef = useRef(null);

  useEffect(() => {
    const nodes = rootRef.current?.querySelectorAll('.fx') || [];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`fc ${PUBLIC_SHELL}`} ref={rootRef}>
      <PageMeta
        path="/landing-page-candidates"
        title="For candidates | Talentmon"
        description="Build one profile, name the salary you want, and let companies reach out. No job boards, no endless applying."
      />

      {/* ===================== NAV ===================== */}
      <nav className="nav">
        <div className="wrap nav-in">
          <Link to="/landing-page" className="brand">
            <span className="mark">
              <img src="/assets/images/talentmon.png" alt="Talentmon" />
            </span>
            <span>Talent<b>mon</b></span>
          </Link>
          <div className="modes">
            <Link to="/landing-page" className="mode">For companies</Link>
            <div className="mode-item">
              <span className="mode active">
                For candidates
                <svg className="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              </span>
              <div className="mode-dd">
                <a href="#how"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>How it works</a>
                <a href="#salary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1v22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>Salary clause</a>
                <a href="#cv"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3M9 3h6M8 12h8M8 16h5" /></svg>Your CV</a>
                <a href="#companies"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M6 21V8l6-4 6 4v13" /><path d="M10 12h.01M14 12h.01M10 16h.01M14 16h.01" /></svg>Companies</a>
                <a href="#get"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg>What you get</a>
              </div>
            </div>
          </div>
          <div className="nav-cta">
            <Link to="/login?tab=candidate" className="btn btn-gold">Log in</Link>
          </div>
          <PublicNavMenu groups={MENU_GROUPS} />
        </div>
      </nav>

      <PublicScroll>
        {/* ===================== HERO ===================== */}
        <header className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy fx">
              <span className="eyebrow">For candidates · Free forever</span>
              <h1>Let the right companies <span className="u">find you</span>.</h1>
              <p className="hero-sub">Build one profile, name the salary you want, and let companies reach out. No job boards, no endless applying — the number you set becomes the floor any company must accept to contact you.</p>
              <div className="hero-actions">
                <Link to="/login?tab=candidate" className="btn btn-gold btn-lg">
                  Create your free profile
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </Link>
                <a href="#how" className="btn btn-ghost btn-lg">See how it works</a>
              </div>
              <ul className="hero-points">
                <li><span className="dot" />Free to join</li>
                <li><span className="dot" />Your salary sets the floor</li>
                <li><span className="dot" />Hidden from your current employer</li>
              </ul>
            </div>

            <div className="card-stage fx">
              <HeroCard />
            </div>
          </div>
          <div className="wrap">
            <CollectingStrip />
          </div>
        </header>

        {/* ===================== HOW IT WORKS ===================== */}
        <section className="section" id="how">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow">How it works</span>
              <h2>Four steps to being discovered</h2>
              <p>You build your profile once. After that, companies do the searching — and pay to reach you.</p>
            </div>
            <div className="steps">
              <div className="step fx">
                <span className="step-num">01</span>
                <div className="step-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg></div>
                <h3>Build your profile</h3>
                <p>Fill in your experience, skills, preferences and the salary you want — once. We turn it into a clean, standardized CV instantly.</p>
              </div>
              <div className="step fx">
                <span className="step-num">02</span>
                <div className="step-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></svg></div>
                <h3>Set your status</h3>
                <ul className="step-status">
                  {STATUS_OPTIONS.map((s) => (
                    <li key={s.key}><StatusIcon status={s} /><div><b>{s.title}</b><span className="d">{s.desc}</span></div></li>
                  ))}
                </ul>
              </div>
              <div className="step fx">
                <span className="step-num">03</span>
                <div className="step-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg></div>
                <h3>Companies unlock you</h3>
                <p>Recruiters find you by skills and experience. To reach you they spend a credit — and accept your salary as the floor.</p>
              </div>
              <div className="step fx">
                <span className="step-num">04</span>
                <div className="step-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg></div>
                <h3>Get contacted directly</h3>
                <p>You're notified the moment someone unlocks you — so every message is real, relevant, and above your minimum.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== TIRED OF APPLYING ===================== */}
        <section className="section tired-sec" id="tired">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow">A better way</span>
              <h2>Tired of applying to a hundred ads?</h2>
              <p>Job hunting shouldn't be a second job. Stop chasing openings one by one — build your profile once and let the offers come to you. Simpler for you, better for everyone.</p>
            </div>
            <div className="compare fx">
              <div className="cmp-card cmp-old">
                <div className="cmp-label">The old way</div>
                <h3>Apply, wait, repeat</h3>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>Rewrite your CV for every single opening</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>Fire off dozens of applications into the void</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>Get ghosted — or never hear back at all</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>Compete on who has the prettiest template</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>Hope your current boss doesn't spot you looking</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>Sit through interviews only to be lowballed</div>
              </div>
              <div className="cmp-card cmp-new">
                <div className="cmp-label">With Talentmon</div>
                <h3>Get found instead</h3>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>One profile, one standardized CV — built once</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>Companies pay to reach you</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>Get notified the instant someone unlocks you</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>Judged on skills and experience, not design</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>Invisible to your current employer, always</div>
                <div className="cmp-li"><span className="cmp-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>Your salary is locked as the floor before they talk</div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== YOUR CV ===================== */}
        <section className="section cv-sec" id="cv">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow" style={{ color: 'var(--lp-gold-2)' }}>Your CV</span>
              <h2>One profile. One clean CV.</h2>
              <p>Fill it once and we generate a standardized CV. Everyone's in the same format — so you're judged on substance, not on who has the prettiest template.</p>
            </div>
            <div className="cv-grid">
              <div className="cv-points fx">
                <div className="cv-point">
                  <span className="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg></span>
                  <div><b>Always up to date</b><span>Change something once and every company sees the new version. There are no old copies of your CV going around.</span></div>
                </div>
                <div className="cv-point">
                  <span className="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg></span>
                  <div><b>Standardized = fair</b><span>Same structure for everyone means companies compare skills and experience, not design tricks.</span></div>
                </div>
                <div className="cv-point">
                  <span className="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
                  <div><b>Anonymous until unlocked</b><span>Companies see your skills and experience, but your name, photo, contact, employers and links stay hidden until they spend a credit.</span></div>
                </div>
                <div className="cv-point">
                  <span className="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg></span>
                  <div><b>See both versions</b><span>Switch between your Anonymous CV and your Unlocked CV, here and in your profile, so you always know what a company sees.</span></div>
                </div>
              </div>
              <DemoCv />
            </div>
          </div>
        </section>

        {/* ===================== SALARY CLAUSE ===================== */}
        <section className="section" id="salary">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow">The salary clause</span>
              <h2>Your salary is a floor — not a wish</h2>
              <p>This is what makes Talentmon different. You set the number you want. The moment a company unlocks you, they accept it — in writing — as the minimum they can offer you.</p>
            </div>
            <div className="salary-grid">
              <div className="sal-points fx">
                <div className="sal-point">
                  <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l6-6 4 4 7-7" /><path d="M14 7h7v7" /></svg></span>
                  <div><b>You set your number</b><span>Add the salary you want to your profile. Companies can see you have a firm floor before they ever spend a credit.</span></div>
                </div>
                <div className="sal-point">
                  <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
                  <div><b>Unlocking means accepting it</b><span>To reveal your details, a company must accept the clause: your stated salary is the minimum they'll offer you. No exceptions.</span></div>
                </div>
                <div className="sal-point">
                  <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg></span>
                  <div><b>No lowball offers, ever</b><span>No more sitting through interviews only to be offered less than you asked. The floor is agreed before the first message.</span></div>
                </div>
                <div className="sal-point">
                  <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></span>
                  <div><b>You only negotiate up</b><span>Your number is the starting point, not the ceiling. Every conversation begins at your floor — or above it.</span></div>
                </div>
              </div>
              <DemoUnlock />
            </div>
          </div>
        </section>

        {/* ===================== AFTER THE UNLOCK ===================== */}
        <section className="section after-sec" id="after">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow" style={{ color: 'var(--lp-gold-2)' }}>After the unlock</span>
              <h2>You're always in the loop — and in control</h2>
            </div>
            <div className="after-grid">
              <div className="after-left fx">
                <p className="after-intro">The moment a company unlocks your profile, everything becomes transparent. You see who they are, and you get to hold them accountable.</p>
                <div className="after-card">
                  <div className="after-card-head">
                    <span className="after-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg></span>
                    <h3>Know the instant you're unlocked</h3>
                  </div>
                  <p>No more black holes. When a company unlocks you, you're notified right away and you see exactly who it is. By then it has already accepted your salary minimum.</p>
                  <DemoNotification />
                </div>
                <div className="after-card">
                  <div className="after-card-head">
                    <span className="after-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg></span>
                    <h3>Rate them back — anonymously</h3>
                  </div>
                  <p>A month after they unlock you, or as soon as they hire you, score their hiring process, communication, culture and benefits. Then the question that carries real weight:</p>
                  <div className="after-pt">
                    <span className="ap-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg></span>
                    <div><b>The salary rule has teeth</b><span>Was the salary minimum from your profile honored? If not, the overall rating is capped at 3 — no matter how perfect everything else was.</span></div>
                  </div>
                  <div className="after-pt">
                    <span className="ap-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
                    <div><b>Completely anonymous</b><span>Companies see the score and comment, never who left it.<br />Rate honestly, with zero risk to you.</span></div>
                  </div>
                </div>
              </div>

              <DemoRating />
            </div>
          </div>
        </section>

        {/* ===================== COMPANIES ===================== */}
        <section className="section companies-sec" id="companies">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow">Companies on Talentmon</span>
              <h2>Vet every company before they vet you</h2>
              <p>Every employer sourcing here has an open profile — ratings, reviews, and whether they actually pay what they promise. It's always available to you, so you never walk in blind.</p>
            </div>
            <div className="sal-points co-points fx">
              <div className="sal-point">
                <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg></span>
                <div><b>Browse the whole directory</b><span>See every company sourcing on the platform. Search by name, or filter by location, industry, size, rating and how often they honor the salary minimum.</span></div>
              </div>
              <div className="sal-point">
                <span className="sk"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" /></svg></span>
                <div><b>Ratings &amp; reviews up front</b><span>Read what other candidates said about a company's hiring process and culture before anyone ever contacts you.</span></div>
              </div>
              <div className="sal-point">
                <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg></span>
                <div><b>Salary minimum accountability</b><span>Reviews flag whether a company respected the salary they agreed to — so your floor stays a promise, not just words.</span></div>
              </div>
              <div className="sal-point">
                <span className="sk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.88 4.24A9.4 9.4 0 0 1 12 4c7 0 10 8 10 8a13.3 13.3 0 0 1-1.9 2.94M6.5 6.5A13.4 13.4 0 0 0 2 12s3 8 10 8a9.5 9.5 0 0 0 5-1.4" /><path d="M2 2l20 20" /></svg></span>
                <div><b>Your employer can't see you</b><span>They're in the list too — but the one company you work for is the only one that can never discover you.</span></div>
              </div>
            </div>
            <DemoCompanies />
            <DemoCompanyProfile />
          </div>
        </section>

        {/* ===================== WHAT YOU GET ===================== */}
        <section className="section" id="get">
          <div className="wrap">
            <div className="sec-head center fx">
              <span className="eyebrow">What you get</span>
              <h2>Built around you — and your privacy</h2>
              <p>Everything works in your favor: you stay in control of who sees you, when, and on what terms.</p>
            </div>
            <div className="bgrid">
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3M9 3h6M8 12h8M8 16h5" /></svg></span>
                <h3>Free profile &amp; instant CV</h3>
                <p>Join free, fill one profile, and get a clean, standardized CV that companies come to.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></svg></span>
                <h3>You control visibility</h3>
                <p>Flip between actively looking, open to offers, or invisible — anytime, in one click.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
                <h3>Hidden from your employer</h3>
                <p>Name your current company and we make sure their recruiters never see you while you search.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l6-6 4 4 7-7" /><path d="M14 7h7v7" /></svg></span>
                <h3>Your salary sets the floor</h3>
                <p>Set your number once — any company that unlocks you accepts it as the minimum they can offer, so you only negotiate up.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg></span>
                <h3>Instant unlock alerts</h3>
                <p>The moment a company spends a credit on you, you're notified and see who it is — and it has already accepted your salary as the floor.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg></span>
                <h3>Rate every company</h3>
                <p>Score the companies that reach you on whether they honored your minimum. Public ratings keep employers honest for everyone.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg></span>
                <h3>Anonymous by default</h3>
                <p>Companies browse your skills and experience, but your identity unlocks only when they spend a credit.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l6-6 4 4 7-7" /></svg></span>
                <h3>See your reach</h3>
                <p>See how many companies viewed, saved and unlocked you — in the last 30 days, 6 months, a year or all time.</p>
              </div>
              <div className="benefit fx">
                <span className="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg></span>
                <h3>No spam, no job boards</h3>
                <p>No mass applying, no feed to perform on. Only companies who unlocked you can message you.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== FINAL CTA ===================== */}
        <section className="cta">
          <div className="wrap cta-in">
            <h2>Ready to be discovered?</h2>
            <p className="cta-desc">Create your free profile in minutes, name your salary, set your visibility, and let the right companies come to you.</p>
            <Link to="/login?tab=candidate&mode=signup" className="btn btn-gold btn-lg">
              Create your free profile
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <p className="cta-fine"><span>Free forever</span><span>No credit card</span><span>Your salary sets the floor</span></p>
          </div>
        </section>

        {/* ===================== FOOTER ===================== */}
        <footer className="foot">
          <div className="wrap">
            <div className="foot-grid">
              <div>
                <Link to="/landing-page" className="brand">
                  <span className="mark">
                    <img src="/assets/images/talentmon.png" alt="Talentmon" />
                  </span>
                  <span>Talent<b>mon</b></span>
                </Link>
                <p className="foot-tag">Build one profile and let companies reach you — on your terms, with your privacy intact.</p>
              </div>
              <div className="foot-col">
                <h4>Candidates</h4>
                <a href="#how">How it works</a>
                <a href="#salary">Salary clause</a>
                <a href="#cv">Your CV</a>
                <a href="#companies">Companies</a>
                <a href="#get">What you get</a>
                <Link to="/login?tab=candidate">Create profile</Link>
              </div>
              <div className="foot-col">
                <h4>Company</h4>
                <Link to="/landing-page">For companies</Link>
                <Link to="/about">About</Link>
                <Link to="/privacy-policy">Privacy</Link>
                <a href={`mailto:${SUPPORT_EMAIL}`}>Contact</a>
              </div>
            </div>
            <div className="foot-bottom">
              <span>© 2026 Talentmon</span>
              <span>Made for people who'd rather be found than apply.</span>
            </div>
          </div>
        </footer>
      </PublicScroll>
    </div>
  );
};

export default ForCandidates;
