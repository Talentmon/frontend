// Regenerates the screenshots in public/help/ used by the company Help & Support
// page (/help).
//
// Usage: start the frontend (vite on 4028) and the backend (3000), then run
//   HELP_SHOTS_EMAIL=<test company email> HELP_SHOTS_PASSWORD=<password> node scripts/help-screenshots.mjs
// HELP_SHOTS_ONLY=credits,payment,alert redoes just those shots (names in SHOTS at the bottom);
// HELP_SHOTS_FILES=unlock-modal,purchased-feedback then writes only those images of them.
// Then put the printed sizes into SHOT_SIZE (src/pages/company/help/HelpParts.jsx), and the
// printed modal corners into MODAL_RADIUS there.
//
// The two modals (unlock-modal, purchased-feedback) are cut out with see-through corners that
// follow their own rounding, so the Help page frames them with the app's corners (Figure `radius`).
//
// It logs in as a test company and replaces the candidate, bookmark, purchase
// and balance responses with the made-up people below, so every picture shows
// the same fake data. All non-GET requests are blocked, so nothing is saved to
// the database. A search with skills picked answers with MATCH_SEARCH, whose cards show a Match ring.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'help');
const BASE = process.env.HELP_SHOTS_BASE || 'http://localhost:4028';
const EMAIL = process.env.HELP_SHOTS_EMAIL;
const PASSWORD = process.env.HELP_SHOTS_PASSWORD;
const CODE = process.env.HELP_SHOTS_CODE || '424242'; // Clerk dev test code for +clerk_test emails
// The frontend repo is public: the login email never shows in a picture, a made-up one does.
const SHOWN_EMAIL = 'hr.nordlight@example.com';
const SCALE = 1.5;
const WEBP_QUALITY = 0.86;

if (!EMAIL || !PASSWORD) {
  console.error('Set HELP_SHOTS_EMAIL and HELP_SHOTS_PASSWORD (a complete-profile test company).');
  process.exit(1);
}

// ---------- Fake data ----------

const NOW = Date.now();
const daysAgo = (days) => new Date(NOW - days * 86400000).toISOString();
const yearIso = (year, month = 1) => new Date(Date.UTC(year, month - 1, 1)).toISOString();

const avatar = (initials, bg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="${bg}"/>` +
      `<text x="50%" y="54%" font-family="Inter,Arial,sans-serif" font-size="58" font-weight="700" fill="#fff" ` +
      `text-anchor="middle" dominant-baseline="middle">${initials}</text></svg>`
  )}`;

const NOTICE = {
  now: { noticeNum: 0, noticeUnit: 'DAY' },
  '2w': { noticeNum: 2, noticeUnit: 'WEEK' },
  '1m': { noticeNum: 1, noticeUnit: 'MONTH' },
  '3m': { noticeNum: 3, noticeUnit: 'MONTH' },
};

// The country each fake city is in (candidates pick their country from a list).
const CITY_COUNTRY = {
  London: 'United Kingdom', Manchester: 'United Kingdom', Bristol: 'United Kingdom', Leeds: 'United Kingdom', Edinburgh: 'United Kingdom',
  'New York': 'United States', Austin: 'United States', Chicago: 'United States', Seattle: 'United States', Boston: 'United States',
  Toronto: 'Canada', Berlin: 'Germany', Amsterdam: 'Netherlands', Dublin: 'Ireland'
};

// All four amounts the backend sends for a net monthly salary, each also in EUR.
function salaryFields(net) {
  const gross = Math.round(net / 0.7 / 50) * 50;
  const amounts = { NetMonth: net, GrossMonth: gross, NetYear: net * 12, GrossYear: gross * 12 };
  return Object.fromEntries(
    Object.entries(amounts).flatMap(([key, value]) => [[`salary${key}`, value], [`salary${key}BaseEur`, value]])
  );
}

function candidate(spec) {
  const cid = `help-cand-${spec.key}`;
  return {
    id: cid,
    anonCode: `TC-${1000 + ([...spec.key].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) % 9000)}`,
    roleTitle: spec.role,
    yearsExperience: spec.years,
    location: spec.city,
    country: CITY_COUNTRY[spec.city] || null,
    status: spec.status,
    profileStrength: 90,
    experiences: spec.jobs.map((job, i) => ({
      id: `${cid}-exp-${i}`,
      candidateId: cid,
      role: job.role,
      company: job.company,
      industry: 'Technology',
      subIndustry: 'IT & Software',
      startDate: yearIso(job.from),
      endDate: job.to ? yearIso(job.to) : null,
      location: spec.city,
      description: job.text,
      tags: [],
      visible: true,
      position: i,
    })),
    education: [
      {
        id: `${cid}-edu`,
        candidateId: cid,
        degree: spec.degree,
        school: spec.school,
        level: spec.level || 'BACHELORS',
        startDate: yearIso(spec.gradYear - 4),
        endDate: yearIso(spec.gradYear),
        location: spec.city,
        description: null,
        visible: true,
        position: 0,
      },
    ],
    certifications: [],
    skills: spec.skills.map((name, i) => ({ id: `${cid}-sk-${i}`, candidateId: cid, name, visible: true, position: i })),
    languages: [
      { id: `${cid}-l0`, candidateId: cid, name: 'Serbian', level: 'Native', note: null, visible: true, position: 0 },
      { id: `${cid}-l1`, candidateId: cid, name: 'English', level: spec.english || 'C1', note: null, visible: true, position: 1 },
    ],
    interests: [],
    projects: [],
    courses: [],
    awards: [],
    organizations: [],
    publications: [],
    websites: [],
    customSections: [
      {
        id: `${cid}-sum`,
        candidateId: cid,
        type: 'summary',
        kind: 'TEXT',
        icon: 'summary',
        title: 'Summary',
        textContent: spec.summary,
        position: 0,
        entries: [],
      },
    ],
    preferences: {
      candidateId: cid,
      mode: spec.mode,
      type: 'FULL_TIME',
      // Net and gross like a real profile (gross ≈ net / 0.7), 12 salaries a year.
      salaryCurrency: 'EUR',
      salaryPeriod: 'MONTH',
      salariesPerYear: 12,
      ...salaryFields(spec.salary),
      ...NOTICE[spec.notice],
      travelReady: !!spec.travel,
      relocationReady: !!spec.relocation,
    },
  };
}

const SEARCH = [
  candidate({
    key: 'a1', role: 'Senior Frontend Developer', years: 7, city: 'London', status: 'ACTIVE', mode: 'HYBRID', salary: 3800, notice: '1m',
    skills: ['React', 'TypeScript', 'Next.js', 'GraphQL', 'Jest', 'Storybook', 'CSS'],
    summary: 'Frontend engineer focused on fast, accessible web apps. Led the move of a large e-commerce storefront to Next.js and built the design system three product teams now share.',
    jobs: [
      { role: 'Senior Frontend Developer', company: 'Shoply', from: 2021, text: 'Own the storefront web app and the shared component library.' },
      { role: 'Frontend Developer', company: 'Brightline Agency', from: 2018, to: 2021, text: 'Built marketing sites and dashboards for fintech clients.' },
    ],
    degree: 'BSc Computer Science', school: 'University of Belgrade', gradYear: 2018,
  }),
  candidate({
    key: 'a2', role: 'Product Designer', years: 5, city: 'Manchester', status: 'OPEN', mode: 'REMOTE', salary: 2900, notice: '2w',
    skills: ['Figma', 'Design Systems', 'Prototyping', 'User Research', 'Webflow'],
    summary: 'Product designer shaping clean, usable interfaces for SaaS teams. Comfortable taking a feature from research and wireframes all the way to a shipped, measured release.',
    jobs: [
      { role: 'Product Designer', company: 'Fleetio Labs', from: 2022, text: 'Design lead for the driver and dispatcher apps.' },
      { role: 'UI Designer', company: 'Pixel Bureau', from: 2020, to: 2022, text: 'Web and mobile UI for agency clients.' },
    ],
    degree: 'BA Graphic Design', school: 'Academy of Arts Novi Sad', gradYear: 2019,
  }),
  candidate({
    key: 'a3', role: 'DevOps Engineer', years: 6, city: 'Chicago', status: 'ACTIVE', mode: 'REMOTE', salary: 4200, notice: 'now', travel: true,
    skills: ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'CI/CD', 'Prometheus'],
    summary: 'Platform engineer who automates everything twice. Cut cloud costs by a third for a payments company while moving 40 services to Kubernetes.',
    jobs: [
      { role: 'DevOps Engineer', company: 'PayGrid', from: 2020, text: 'Kubernetes platform and CI/CD for 40+ services.' },
      { role: 'System Administrator', company: 'Telekom Services', from: 2018, to: 2020, text: 'Linux servers and monitoring.' },
    ],
    degree: 'BSc Electrical Engineering', school: 'University of Niš', gradYear: 2018,
  }),
  candidate({
    key: 'a4', role: 'Data Analyst', years: 3, city: 'New York', status: 'ACTIVE', mode: 'HYBRID', salary: 1900, notice: 'now',
    skills: ['SQL', 'Python', 'Power BI', 'Excel', 'dbt'],
    summary: 'Analyst turning messy sales and marketing data into dashboards people actually use. Strong SQL, practical Python, and a habit of asking why a number moved.',
    jobs: [
      { role: 'Data Analyst', company: 'RetailHub', from: 2022, text: 'Sales and marketing reporting in Power BI.' },
      { role: 'Junior Analyst', company: 'MarketView', from: 2021, to: 2022, text: 'Survey data and Excel reporting.' },
    ],
    degree: 'BSc Statistics', school: 'University of Belgrade', gradYear: 2021,
  }),
  candidate({
    key: 'a5', role: 'QA Automation Engineer', years: 4, city: 'Leeds', status: 'OPEN', mode: 'REMOTE', salary: 2400, notice: '1m',
    skills: ['Playwright', 'Cypress', 'Selenium', 'Java', 'API testing'],
    summary: 'QA engineer who builds test suites developers trust. Took a flaky 2-hour regression run down to 12 stable minutes.',
    jobs: [
      { role: 'QA Automation Engineer', company: 'Testwise', from: 2021, text: 'End-to-end and API test automation.' },
      { role: 'QA Engineer', company: 'CodeMill', from: 2020, to: 2021, text: 'Manual and exploratory testing.' },
    ],
    degree: 'BSc Software Engineering', school: 'University of Kragujevac', gradYear: 2020,
  }),
  candidate({
    key: 'a6', role: 'Mobile Developer (Flutter)', years: 5, city: 'Austin', status: 'ACTIVE', mode: 'REMOTE', salary: 3300, notice: '2w',
    skills: ['Flutter', 'Dart', 'Firebase', 'iOS', 'Android', 'REST'],
    summary: 'Mobile developer with four apps in the stores, the largest with 300k users. Cares about smooth animations, offline mode and small app sizes.',
    jobs: [
      { role: 'Mobile Developer', company: 'Appcraft', from: 2021, text: 'Flutter apps for retail and banking clients.' },
      { role: 'Android Developer', company: 'Nova Mobile', from: 2019, to: 2021, text: 'Native Android development.' },
    ],
    degree: 'BSc Computer Science', school: 'University of Novi Sad', gradYear: 2019,
  }),
  candidate({
    key: 'a7', role: 'Project Manager', years: 9, city: 'Boston', status: 'OPEN', mode: 'ONSITE', salary: 3600, notice: '3m', travel: true,
    skills: ['Scrum', 'Jira', 'Stakeholder management', 'Budgeting', 'Risk management'],
    summary: 'Delivery-focused project manager for software and infrastructure projects. Keeps teams calm, clients informed and budgets where they were promised.',
    jobs: [
      { role: 'Project Manager', company: 'Infra Solutions', from: 2019, text: 'Delivery of ERP and infrastructure projects.' },
      { role: 'Team Lead', company: 'Softline', from: 2016, to: 2019, text: 'Led a team of eight developers.' },
    ],
    degree: 'MSc Management', school: 'Faculty of Organizational Sciences', level: 'MASTERS', gradYear: 2016,
  }),
  candidate({
    key: 'a8', role: 'Backend Developer (Java)', years: 6, city: 'Seattle', status: 'ACTIVE', mode: 'HYBRID', salary: 3900, notice: '1m', relocation: true,
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Kafka', 'Microservices'],
    summary: 'Backend developer building reliable payment and booking systems. Happiest when designing clean APIs and making slow queries fast.',
    jobs: [
      { role: 'Backend Developer', company: 'TravelNest', from: 2020, text: 'Booking and payment microservices.' },
      { role: 'Java Developer', company: 'BankSoft', from: 2018, to: 2020, text: 'Core banking integrations.' },
    ],
    degree: 'BSc Computer Science', school: 'University of Belgrade', gradYear: 2018,
  }),
  candidate({
    key: 'a9', role: 'Full-stack Developer', years: 4, city: 'Bristol', status: 'ACTIVE', mode: 'REMOTE', salary: 2800, notice: 'now',
    skills: ['Node.js', 'React', 'PostgreSQL', 'Docker', 'TypeScript'],
    summary: 'Full-stack developer who likes owning a feature end to end, from the database schema to the last button. Shipped two SaaS products from zero.',
    jobs: [
      { role: 'Full-stack Developer', company: 'Startbase', from: 2021, text: 'Built two SaaS products from scratch.' },
      { role: 'Web Developer', company: 'Freelance', from: 2020, to: 2021, text: 'Websites and small web apps.' },
    ],
    degree: 'BSc Information Technology', school: 'Higher Technical School Subotica', gradYear: 2020,
  }),
];

// What Search finds for the saved filter "Frontend · React" (Frontend Developer; React, TypeScript, Jest),
// best match first, with the Match the backend would give (position and skills, equal parts):
// a1 has the position as headline and all 3 skills → 100%; m1 has it as headline and 2 of 3 skills → 83%;
// m2 had it only as an older job (50%) and has all 3 skills → 75%.
const MATCH_SEARCH = [
  { ...SEARCH[0], match: 100 },
  {
    ...candidate({
      key: 'm1', role: 'Frontend Developer', years: 4, city: 'Leeds', status: 'OPEN', mode: 'REMOTE', salary: 2700, notice: '2w',
      skills: ['React', 'TypeScript', 'Vue', 'Tailwind CSS', 'Figma'],
      summary: 'Frontend developer who enjoys turning designs into fast, tidy interfaces. Maintains a React component library and the checkout flow of a busy online shop.',
      jobs: [
        { role: 'Frontend Developer', company: 'Cartwheel', from: 2022, text: 'Checkout flow and the shared React components.' },
        { role: 'Junior Web Developer', company: 'Studio Nine', from: 2020, to: 2022, text: 'Landing pages and email templates.' },
      ],
      degree: 'BSc Computer Science', school: 'University of Novi Sad', gradYear: 2020,
    }),
    match: 83,
  },
  {
    ...candidate({
      key: 'm2', role: 'Full-stack Developer', years: 6, city: 'Manchester', status: 'ACTIVE', mode: 'HYBRID', salary: 3400, notice: '1m',
      skills: ['React', 'TypeScript', 'Jest', 'Node.js', 'PostgreSQL'],
      summary: 'Full-stack developer with a frontend start: four years building React apps before moving on to APIs and databases. Writes tests first.',
      jobs: [
        { role: 'Full-stack Developer', company: 'Ledgerly', from: 2022, text: 'Billing APIs and the React dashboard on top of them.' },
        { role: 'Frontend Developer', company: 'Brightline Agency', from: 2018, to: 2022, text: 'React dashboards for fintech clients.' },
      ],
      degree: 'BSc Software Engineering', school: 'University of Belgrade', gradYear: 2018,
    }),
    match: 75,
  },
];

const SAVED_FILTERS = [
  { id: 'help-sf-0', name: 'Frontend · React', filters: { position: 'Frontend Developer', skills: ['React', 'TypeScript', 'Jest'] }, createdAt: daysAgo(30), updatedAt: daysAgo(30) },
  { id: 'help-sf-1', name: 'Senior React · London', filters: { position: 'Frontend Developer', location: 'London', experience: '5-10' }, createdAt: daysAgo(20), updatedAt: daysAgo(20) },
  { id: 'help-sf-2', name: 'Remote designers', filters: { position: 'Designer', status: 'OPEN' }, createdAt: daysAgo(9), updatedAt: daysAgo(9) },
];

// `note`: one text (written the day it was saved), or several [text, minutes ago], oldest first.
const bookmark = (cand, i, note = null, savedDaysAgo = i + 1) => ({
  id: `help-bm-${cand.id}`,
  companyId: 'help-company',
  candidateId: cand.id,
  notes: (Array.isArray(note) ? note : note ? [[note, savedDaysAgo * 1440]] : []).map(([text, minutes], n) => ({
    id: `help-note-${cand.id}-${n}`,
    text,
    createdAt: new Date(NOW - minutes * 60000).toISOString(),
    author: { id: 'help-member', name: 'You', removed: false, you: true },
    editedAt: null,
    editedBy: null,
  })),
  sortIndex: i,
  pocket: 'SHARED',
  bookmarkedByMemberId: 'help-member',
  bookmarkedAt: daysAgo(savedDaysAgo),
  overflowDeadline: null,
  bookmarkedBy: null,
  canRemove: true,
  candidate: cand,
});

const BOOKMARKS = [
  bookmark(SEARCH[0], 0, [
    ['Came in through a team referral.', 1440],
    ['Strong design-system experience. Ask about the Next.js migration in the first call.', 180],
    ['Available for a call next week, prefers mornings.', 20],
  ]),
  bookmark(SEARCH[2], 1),
  bookmark(SEARCH[3], 2, 'Good fit for the reporting role, available right away.'),
  bookmark(SEARCH[5], 3),
  bookmark(SEARCH[7], 4),
  bookmark(SEARCH[8], 5),
];

const purchase = (spec) => {
  const base = candidate(spec);
  return {
    ...base,
    name: spec.name,
    photoUrl: avatar(spec.initials, spec.color),
    email: spec.email,
    phone: spec.phone,
    linkedin: spec.linkedin,
    currentEmployerName: spec.jobs[0].company,
    id: `help-pur-${spec.key}`,
    candidateId: base.id,
    recruitmentStatus: spec.pipeline,
    notes: spec.notes
      ? [{
          id: `help-note-${spec.key}`,
          text: spec.notes,
          createdAt: daysAgo(spec.unlocked - 1),
          author: { id: 'help-member', name: 'You', removed: false, you: true },
          editedAt: null,
          editedBy: null,
        }]
      : [],
    updatedAt: daysAgo(spec.unlocked - 1),
    // Days since the status last changed (defaults to the day after the unlock).
    statusChangedAt: daysAgo(spec.statusDays ?? spec.unlocked - 1),
    hiringFor: spec.hiringFor || null,
    unlockedAt: daysAgo(spec.unlocked),
    creditsSpent: 1,
    unlockedBy: null,
    hire: spec.hire || null,
  };
};

const PURCHASES = [
  purchase({
    key: 'b1', hiringFor: 'Frontend Developer', name: 'Emily Carter', initials: 'EC', color: '#3b6fb0', email: 'emily.carter@example.com', phone: '+44 7700 900123', linkedin: 'https://linkedin.com/in/example-emily',
    unlocked: 2, pipeline: 'NEW',
    role: 'Senior Frontend Developer', years: 6, city: 'London', status: 'ACTIVE', mode: 'HYBRID', salary: 3700, notice: '1m',
    skills: ['React', 'TypeScript', 'Redux', 'Next.js', 'Testing Library', 'Figma'],
    summary: 'Frontend developer building dashboards and booking flows for travel products. Mentors juniors and runs the team’s code reviews.',
    jobs: [
      { role: 'Senior Frontend Developer', company: 'TripLane', from: 2021, text: 'Booking flow and partner dashboard.' },
      { role: 'Frontend Developer', company: 'WebForge', from: 2019, to: 2021, text: 'React apps for agency clients.' },
    ],
    degree: 'BSc Software Engineering', school: 'University of Belgrade', gradYear: 2019,
  }),
  purchase({
    key: 'b2', hiringFor: 'DevOps Engineer', statusDays: 16, name: 'James Mitchell', initials: 'JM', color: '#2f9e69', email: 'james.mitchell@example.com', phone: '+44 7700 900456', linkedin: 'https://linkedin.com/in/example-james',
    unlocked: 6, pipeline: 'CONTACTED', notes: 'Called on Monday, sending the task on Wednesday.',
    role: 'DevOps Engineer', years: 5, city: 'Manchester', status: 'ACTIVE', mode: 'REMOTE', salary: 4000, notice: '2w',
    skills: ['AWS', 'Terraform', 'Kubernetes', 'GitHub Actions', 'Linux'],
    summary: 'DevOps engineer running cloud platforms for SaaS companies. Infrastructure as code, sensible alerts and calm on-call nights.',
    jobs: [
      { role: 'DevOps Engineer', company: 'CloudNine', from: 2021, text: 'AWS platform for 25 microservices.' },
      { role: 'Junior DevOps', company: 'Hostline', from: 2019, to: 2021, text: 'CI/CD and server automation.' },
    ],
    degree: 'BSc Computer Engineering', school: 'University of Novi Sad', gradYear: 2019,
  }),
  purchase({
    key: 'b3', hiringFor: 'Product Designer', name: 'Sarah Thompson', initials: 'ST', color: '#C98A1F', email: 'sarah.thompson@example.com', phone: '+1 212 555 0147', linkedin: 'https://linkedin.com/in/example-sarah',
    unlocked: 12, pipeline: 'INTERVIEWED', notes: 'Great second interview. Waiting for the reference check.',
    role: 'Product Designer', years: 6, city: 'New York', status: 'OPEN', mode: 'HYBRID', salary: 3100, notice: '1m',
    skills: ['Figma', 'UX Research', 'Prototyping', 'Design Systems', 'Usability testing'],
    summary: 'Product designer for fintech and health apps. Runs research herself and turns it into simple, tested interfaces.',
    jobs: [
      { role: 'Product Designer', company: 'HealthPal', from: 2021, text: 'Patient app and clinic dashboard.' },
      { role: 'UX Designer', company: 'FinFlow', from: 2018, to: 2021, text: 'Mobile banking experience.' },
    ],
    degree: 'MA Interaction Design', school: 'University of Arts Belgrade', level: 'MASTERS', gradYear: 2018,
  }),
  purchase({
    key: 'b4', hiringFor: 'Backend Developer', name: 'Michael Brooks', initials: 'MB', color: '#7a4fb0', email: 'michael.brooks@example.com', phone: '+1 512 555 0183', linkedin: 'https://linkedin.com/in/example-michael',
    unlocked: 34, pipeline: 'HIRED',
    hire: { id: 'help-hire-1', purchaseId: 'help-pur-b4', hireDate: daysAgo(12), position: 'Backend Developer', salaryClauseRespected: true, ratingOverall: 5, comments: null, createdAt: daysAgo(12) },
    role: 'Backend Developer (Node.js)', years: 4, city: 'Austin', status: 'ACTIVE', mode: 'REMOTE', salary: 2900, notice: 'now',
    skills: ['Node.js', 'NestJS', 'PostgreSQL', 'Redis', 'Docker'],
    summary: 'Backend developer building APIs for logistics and e-commerce. Clean code, good tests and clear documentation.',
    jobs: [
      { role: 'Backend Developer', company: 'ShipRoute', from: 2021, text: 'Tracking and routing APIs.' },
      { role: 'Junior Developer', company: 'Devhouse', from: 2020, to: 2021, text: 'REST APIs and integrations.' },
    ],
    degree: 'BSc Computer Science', school: 'University of Niš', gradYear: 2020,
  }),
  purchase({
    key: 'b5', hiringFor: 'Frontend Developer', name: 'Olivia Bennett', initials: 'OB', color: '#cf4b4b', email: 'olivia.bennett@example.com', phone: '+1 416 555 0129', linkedin: 'https://linkedin.com/in/example-olivia',
    unlocked: 41, pipeline: 'REJECTED', notes: 'Looking for a fully remote role only.',
    role: 'QA Engineer', years: 3, city: 'Toronto', status: 'OPEN', mode: 'REMOTE', salary: 2100, notice: '2w',
    skills: ['Cypress', 'Postman', 'Jira', 'SQL', 'Test planning'],
    summary: 'QA engineer with an eye for edge cases. Writes clear bug reports and automated checks for web apps.',
    jobs: [
      { role: 'QA Engineer', company: 'Bugless', from: 2021, text: 'Manual and automated testing of web apps.' },
    ],
    degree: 'BSc Information Systems', school: 'University of Kragujevac', gradYear: 2021,
  }),
];

const BALANCE = 86; // above the alert level below, so the header shows no low-balance warning

const SAVED_CARDS = [
  { id: 'help-pm-visa', type: 'card', card: { type: 'visa', last4: '4242', expiry_month: 12, expiry_year: 2030 } },
  { id: 'help-pm-mc', type: 'card', card: { type: 'mastercard', last4: '5454', expiry_month: 3, expiry_year: 2029 } },
];

// A just-registered company: only the name and login email are filled in.
const NEW_COMPANY = {
  foundedYear: null,
  industry: null,
  size: null,
  location: null,
  country: null,
  address: null,
  description: null,
  website: null,
  contactEmail: null,
  phone: null,
  linkedinUrl: null,
  registrationNumber: null,
  pib: null,
  workMode: null,
  flexibleHours: false,
  benefits: [],
  salaryViewBasis: null,
  salaryViewPeriod: null,
  salaryViewCurrency: null,
  paymentCurrency: null,
  profileComplete: false,
  missingFields: ['foundedYear', 'industry', 'size', 'location', 'country', 'address', 'description', 'salaryViewBasis', 'salaryViewPeriod', 'salaryViewCurrency', 'paymentCurrency'],
};

const BASE_OVERRIDES = {
  // A search with skills picked is the saved filter "Frontend · React"; anything else, the plain list.
  'candidates/search': (real, url) => {
    const items = JSON.parse(url.searchParams.get('filters') || '{}').skills?.length ? MATCH_SEARCH : SEARCH;
    return { items, total: items.length, page: 1, limit: 20, totalPages: 1 };
  },
  'companies/me/bookmarks': () => BOOKMARKS,
  'companies/me/bookmarks/limit': () => ({ limit: 10, count: BOOKMARKS.length, personalLimit: 0, personalUsed: 0, overflowDeadline: null }),
  'companies/me/purchases': () => PURCHASES,
  'companies/me/credits/balance': (real) => ({ ...real, balance: BALANCE, lowBalanceThreshold: 10 }),
  'companies/me/saved-search-filters': () => SAVED_FILTERS,
  'companies/me/payment-methods': () => SAVED_CARDS,
  'companies/me/credits/low-balance-alert': () => ({ enabled: true, thresholdCredits: 10 }),
  // A team pace of 12 unlocks a month, for the alert's suggestion and "goes off in" line.
  'companies/me/credits/usage-analytics': (real) => ({ ...real, pace: { ...real?.pace, perMonth: 12 } }),
  // The Team tab: the owner with a name, a teammate and a pending invite, 3 of 5 seats.
  'companies/me/team': (real) => {
    const owner = (Array.isArray(real) && (real.find((m) => m.role === 'OWNER') || real[0])) || { id: 'help-owner', role: 'OWNER', status: 'ACTIVE', isYou: true };
    return [
      { ...owner, name: 'Hannah Lewis', email: SHOWN_EMAIL },
      { id: 'help-tm-1', name: 'Daniel Reed', email: 'daniel.reed@example.com', role: 'MEMBER', status: 'ACTIVE', isYou: false, joinedAt: daysAgo(40) },
      { id: 'help-tm-2', name: null, email: 'lena.hoffman@example.com', role: 'MEMBER', status: 'PENDING', inviteExpired: false, invitedAt: daysAgo(2), inviteExpiresAt: daysAgo(-5), isYou: false },
    ];
  },
  'companies/me/team/seats': (real) => ({ ...real, used: 3, limit: 5 }),
};

const NEW_COMPANY_OVERRIDES = {
  ...BASE_OVERRIDES,
  'auth/me': (real) => ({ ...real, company: { ...real.company, ...NEW_COMPANY } }),
  'companies/me': (real) => ({ ...real, ...NEW_COMPANY }),
};

// ---------- Browser helpers ----------

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.Clerk?.loaded, null, { timeout: 30000 });
  if (await page.evaluate(() => !!window.Clerk?.session)) return;
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await page.click('button[type="submit"]');
  const next = await Promise.race([
    page.waitForSelector('#loginCode', { timeout: 20000 }).then(() => 'code'),
    page.waitForFunction(() => !!window.Clerk?.session, null, { timeout: 20000 }).then(() => 'in'),
  ]);
  if (next === 'code') {
    await page.fill('#loginCode', CODE);
    await page.click('button:has-text("Confirm & log in")');
  }
  await page.waitForFunction(() => !!window.Clerk?.session, null, { timeout: 20000 });
}

let activeOverrides = BASE_OVERRIDES;

async function installApiMock(page) {
  await page.route(/:3000\/api\//, async (route) => {
    const req = route.request();
    if (req.method() !== 'GET') {
      console.log('  blocked', req.method(), new URL(req.url()).pathname);
      return route.abort();
    }
    const key = new URL(req.url()).pathname.replace(/^\/api\//, '');
    const override = activeOverrides[key];
    const response = await route.fetch();
    const text = (await response.text()).split(EMAIL).join(SHOWN_EMAIL);
    if (!override) return route.fulfill({ response, body: text });
    let real = null;
    try { real = JSON.parse(text); } catch { /* not JSON */ }
    return route.fulfill({ response, json: override(real, new URL(req.url())) });
  });
}

let converter;
const sizes = {};
const radii = {};
const files = process.env.HELP_SHOTS_FILES?.split(',').map((name) => name.trim());

async function save(buffer, name) {
  if (files && !files.includes(name)) return console.log(`  kept ${name}.webp (not in HELP_SHOTS_FILES)`);
  const result = await converter.evaluate(
    async ({ src, quality }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return { url: canvas.toDataURL('image/webp', quality), w: img.naturalWidth, h: img.naturalHeight };
    },
    { src: `data:image/png;base64,${buffer.toString('base64')}`, quality: WEBP_QUALITY }
  );
  const webp = Buffer.from(result.url.split(',')[1], 'base64');
  writeFileSync(path.join(OUT, `${name}.webp`), webp);
  sizes[`/help/${name}.webp`] = [result.w, result.h];
  console.log(`  saved ${name}.webp ${result.w}×${result.h} (${Math.round(webp.length / 1024)} KB)`);
}

const settle = (page, ms = 700) => page.waitForTimeout(ms);

// A modal cut out of the page: everything but the modal goes invisible (the dimmed backdrop and
// the page behind it, the modal's own shadow), so its rounded corners come out see-through.
// Prints the modal's corner for MODAL_RADIUS (src/pages/company/help/HelpParts.jsx).
async function saveCutOut(page, locator, name) {
  const handle = await locator.elementHandle();
  radii[name] = await handle.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
  await handle.evaluate((el) => {
    el.setAttribute('data-shot-target', '');
    for (let node = el; node.parentElement; node = node.parentElement) {
      node.parentElement.setAttribute('data-shot-around', '');
      for (const sibling of node.parentElement.children) if (sibling !== node) sibling.setAttribute('data-shot-hide', '');
    }
    const style = document.createElement('style');
    style.id = 'shot-isolate';
    style.textContent = `
      [data-shot-hide] { visibility: hidden !important; }
      [data-shot-around] { background: transparent !important; backdrop-filter: none !important; box-shadow: none !important; }
      [data-shot-around]::before, [data-shot-around]::after { visibility: hidden !important; }
      [data-shot-target] { box-shadow: none !important; }`;
    document.head.appendChild(style);
  });
  try {
    const box = await locator.boundingBox();
    await save(await page.screenshot({ clip: box, omitBackground: true }), name);
  } finally {
    await page.evaluate(() => {
      document.getElementById('shot-isolate')?.remove();
      for (const attr of ['data-shot-target', 'data-shot-around', 'data-shot-hide']) {
        document.querySelectorAll(`[${attr}]`).forEach((node) => node.removeAttribute(attr));
      }
    });
  }
}

// A card taller than the window only gets painted where the page's scroll area
// shows it, so card shots use a taller window for a moment.
async function withTallWindow(page, run, height = 1500) {
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width, height });
  await settle(page, 500);
  try {
    return await run();
  } finally {
    await page.setViewportSize(size);
    await settle(page, 300);
  }
}

async function open(page, route, readySelector) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  // The first request after the dev database has been idle can fail — one reload covers it.
  await page.waitForSelector(readySelector, { timeout: 20000 }).catch(async () => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector(readySelector, { timeout: 30000 });
  });
  await settle(page, 1200);
}

// Screenshot of the page area from the top of `fromSel` to the bottom of `toSel`, across <main>.
async function clipBetween(page, fromSel, toSel, pad = 16) {
  const clip = await page.evaluate(
    ([from, to, padding]) => {
      const find = (sel) => (typeof sel === 'string' ? document.querySelector(sel) : null);
      const top = find(from).getBoundingClientRect();
      const bottom = find(to).getBoundingClientRect();
      const main = document.querySelector('main').getBoundingClientRect();
      return {
        x: main.left + 6,
        y: top.top + window.scrollY + 2, // skip the site header's bottom edge
        width: main.width - 12,
        height: bottom.bottom - top.top + padding,
      };
    },
    [fromSel, toSel, pad]
  );
  return page.screenshot({ clip, fullPage: true });
}

// Tags the first element matching `selector` whose text includes `text`, so it can be addressed by id.
async function tag(page, selector, text, id) {
  await page.evaluate(
    ([sel, needle, newId]) => {
      const el = [...document.querySelectorAll(sel)].find((node) => node.textContent.includes(needle));
      if (el) el.id = newId;
    },
    [selector, text, id]
  );
}

// ---------- Shots ----------

async function shotProfile(page) {
  console.log('profile');
  activeOverrides = NEW_COMPANY_OVERRIDES;
  await open(page, '/company-profile-settings', 'text=Complete your company profile');
  // The logo upload is not in the guide yet.
  await page.evaluate(() => {
    const logo = [...document.querySelectorAll('main [class*="_card_"]')].find((el) => el.textContent.includes('Company logo'));
    if (logo) logo.style.display = 'none';
  });
  await tag(page, 'main [class*="_card_"]', 'Basic information', 'help-basic');
  await page.evaluate(() => {
    const head = document.querySelector('main h1')?.closest('div[class*="_head_"]');
    if (head) head.id = 'help-head';
  });
  // Banner and Basic information are taller than the window.
  await withTallWindow(page, async () => {
    await save(await clipBetween(page, '#help-head', '#help-basic', 4), 'profile-required');
  }, 1700);
  activeOverrides = BASE_OVERRIDES;
}

async function shotCredits(page) {
  console.log('credits');
  await open(page, '/credit-management', 'text=Credits management');
  await page.locator('nav button', { hasText: 'Purchase' }).first().click();
  await page.waitForSelector('text=Choose a Credits package');
  await settle(page, 1500);
  await page.evaluate(() => {
    const head = document.querySelector('main h1')?.closest('div[class*="_head_"]');
    if (head) head.id = 'help-head';
    // Stop after the first row of packages; the rest repeat the same layout.
    const firstRow = [...document.querySelectorAll('main [class*="_pkg_"]')].slice(0, 4).pop();
    if (firstRow) firstRow.id = 'help-pkg-row';
  });
  await save(await clipBetween(page, '#help-head', '#help-pkg-row', 12), 'credits-packages');
}

async function openCreditsTab(page, tabName, readySelector) {
  await open(page, '/credit-management', 'text=Credits management');
  await page.locator('nav button', { hasText: tabName }).first().click();
  await page.waitForSelector(readySelector);
  await settle(page, 1200);
}

async function shotPaymentMethods(page) {
  console.log('payment methods');
  await openCreditsTab(page, 'Payment', 'text=Visa ending in 4242');
  await page.locator('button', { hasText: 'Manage cards' }).click();
  await settle(page, 500);
  await save(await page.locator('main [class*="pmPanel"]').screenshot(), 'credits-payment-methods');
}

async function shotLowBalanceAlert(page) {
  console.log('low balance alert');
  await openCreditsTab(page, 'Settings', '#lba-threshold');
  await save(await page.locator('main [class*="settingsCard"]').screenshot(), 'credits-alert');
}

async function shotSearch(page) {
  console.log('search');
  await open(page, '/candidate-search-dashboard', 'text=Senior Frontend Developer');
  await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById('app-scroll')?.scrollTo(0, 0); });
  await settle(page);
  await save(await page.screenshot(), 'search-overview');

  const firstCard = page.locator('[class*="_card_"]').filter({ has: page.locator('button', { hasText: 'Unlock' }) }).first();
  await save(await firstCard.screenshot(), 'search-card');

  await firstCard.locator('button', { hasText: 'Preview CV' }).click();
  await settle(page, 900);
  await save(await page.screenshot(), 'search-preview');
  await page.keyboard.press('Escape');
  await settle(page, 500);
  // Escape usually closes the drawer already; its close button then sits off-screen.
  await page.locator('aside button[aria-label="Close"]').first().click({ timeout: 2000 }).catch(() => {});
  await settle(page, 600);

  const card = page.locator('[class*="_card_"]').filter({ hasText: 'Data Analyst' }).first();
  await card.locator('button', { hasText: 'Unlock' }).click();
  const modal = page.locator('[role="dialog"][aria-labelledby="unlockModalTitle"]');
  await modal.waitFor();
  await settle(page, 600);
  await saveCutOut(page, modal, 'unlock-modal');
  await modal.locator('button', { hasText: 'Cancel' }).click();
}

async function shotSearchMatch(page) {
  console.log('search-match');
  await open(page, '/candidate-search-dashboard', 'text=Senior Frontend Developer');
  await page.locator('button', { hasText: 'Frontend · React' }).first().click();
  await page.waitForSelector('[class*="_scRing_"]');
  // Basic search (folded, it still shows its Position), Salary and Experience & education folded,
  // so the picked skills show.
  for (const id of ['basic', 'salary', 'experience']) {
    const toggle = page.locator(`#filter-group-toggle-${id}[aria-expanded="true"]`);
    if (await toggle.count()) await toggle.click();
  }
  // The clicks scroll the page (it scrolls in #app-scroll, not the window); back to the results bar.
  await page.evaluate(() => {
    document.getElementById('app-scroll')?.scrollTo(0, 0);
    // The filters' own scroll: start at Basic search, whose summary shows the position.
    const head = document.getElementById('filter-group-toggle-basic');
    const body = head?.closest('[class*="filtersBody"]');
    if (body) body.scrollTop += head.getBoundingClientRect().top - body.getBoundingClientRect().top - 12;
  });
  await page.mouse.move(0, 0);
  await settle(page, 900);
  await save(await page.screenshot(), 'search-match');
}

// Filter settings → Match, with a direction picked for salary (lower is better) and years (more is better).
async function shotFilterSettings(page) {
  console.log('filter-settings-match');
  activeOverrides = {
    ...BASE_OVERRIDES,
    'companies/me': (real) => ({ ...real, matchSalaryPreference: 'LOWER', matchExperiencePreference: 'HIGHER' }),
  };
  await open(page, '/company-profile-settings', 'text=Company profile settings');
  await page.locator('nav[class*="sidenav"] button', { hasText: 'Filter settings' }).click();
  await page.waitForSelector('text=How Search ranks the candidates your filters find.');
  await settle(page, 1200);
  const card = page.locator('main [class*="_card_"]').filter({ hasText: 'How Search ranks the candidates your filters find.' }).last();
  // The page head stays on top while the page scrolls: put the card just under it, all of it in view.
  await withTallWindow(page, async () => {
    await card.evaluate((el) => {
      const head = document.querySelector('main h1')?.closest('div[class*="_head_"]');
      const below = head ? head.getBoundingClientRect().bottom : 0;
      document.getElementById('app-scroll').scrollTop += el.getBoundingClientRect().top - below - 16;
    });
    await settle(page, 400);
    await save(await card.screenshot(), 'filter-settings-match');
  });
  activeOverrides = BASE_OVERRIDES;
}

async function shotBookmarks(page) {
  console.log('bookmarks');
  await open(page, '/bookmarked-candidates', 'text=Senior Frontend Developer');
  await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById('app-scroll')?.scrollTo(0, 0); });
  await settle(page);
  await save(await page.screenshot(), 'bookmarks-overview');

  const noted = page.locator('article').filter({ hasText: 'Senior Frontend Developer' }).first();
  const notesButton = noted.locator('button[aria-label^="Notes"]');
  await notesButton.click();
  await settle(page, 800);
  // Opening puts the cursor in the new-note field; the picture shows it at rest.
  await page.evaluate(() => document.activeElement?.blur());
  await page.mouse.move(0, 0);
  await withTallWindow(page, async () => {
    await noted.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page, 400);
    await save(await noted.screenshot(), 'bookmarks-notes');
  });
  await notesButton.click();
  await settle(page, 500);

  await page.locator('button', { hasText: 'Select multiple' }).click();
  await settle(page, 500);
  // In select mode the whole card is the checkbox.
  const cards = page.locator('[role="checkbox"]');
  await cards.nth(0).click();
  await cards.nth(2).click();
  await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById('app-scroll')?.scrollTo(0, 0); });
  await settle(page, 700);
  await save(await page.screenshot(), 'bookmarks-select');
}

async function shotPurchased(page) {
  console.log('purchased');
  await open(page, '/purchased-profiles', 'text=Emily Carter');
  await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById('app-scroll')?.scrollTo(0, 0); });
  await settle(page);
  await save(await page.screenshot(), 'purchased-overview');

  const card = page.locator('article').filter({ hasText: 'Sarah Thompson' }).first();
  // The card is almost as tall as the window, so the fixed site header would cover its top edge.
  await page.evaluate(() => { document.querySelector('header').style.visibility = 'hidden'; });
  // Its note open (the button beside the name) and Hire tracking open: the steps, and Move to / Reject.
  await card.locator('button[aria-label^="Notes"]').click();
  await settle(page, 800);
  // Opening puts the cursor in the new-note field; the picture shows it at rest.
  await page.evaluate(() => document.activeElement?.blur());
  await card.locator('button', { hasText: 'Hire tracking' }).click();
  await settle(page, 600);
  await page.mouse.move(0, 0);
  await withTallWindow(page, async () => {
    await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page, 400);
    await save(await card.screenshot(), 'purchased-card');
  }, 1900);
  await page.evaluate(() => { document.querySelector('header').style.visibility = ''; });

  const other = page.locator('article').filter({ hasText: 'James Mitchell' }).first();
  await other.locator('button', { hasText: 'Hire tracking' }).click();
  await other.locator('[role="group"][aria-label="Hire stage"] button', { hasText: 'Hired' }).click();
  const modal = page.locator('[role="dialog"][aria-label="Hiring feedback"]');
  await modal.waitFor();
  await settle(page, 600);
  await saveCutOut(page, modal, 'purchased-feedback');
}

async function shotSettingsTab(page, tabName, waitText, file) {
  console.log(file);
  await open(page, '/company-profile-settings', 'text=Company profile settings');
  await page.locator('nav[class*="sidenav"] button', { hasText: tabName }).click();
  await page.waitForSelector(`text=${waitText}`);
  await settle(page, 1200);
  const panel = page.locator('main [class*="_panel_"]').first();
  // The page head stays on top while the page scrolls: put the panel just under it, all of it in view.
  await withTallWindow(page, async () => {
    await panel.evaluate((el) => {
      const head = document.querySelector('main h1')?.closest('div[class*="_head_"]');
      const below = head ? head.getBoundingClientRect().bottom : 0;
      document.getElementById('app-scroll').scrollTop += el.getBoundingClientRect().top - below - 16;
    });
    await page.mouse.move(0, 0);
    await settle(page, 400);
    await save(await panel.screenshot(), file);
  }, 2000);
}

// ---------- Run ----------

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SCALE });
converter = await context.newPage();
const page = await context.newPage();
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));

await login(page);
await installApiMock(page);

const SHOTS = {
  profile: shotProfile,
  credits: shotCredits,
  payment: shotPaymentMethods,
  alert: shotLowBalanceAlert,
  search: shotSearch,
  match: shotSearchMatch,
  filters: shotFilterSettings,
  bookmarks: shotBookmarks,
  purchased: shotPurchased,
  team: (p) => shotSettingsTab(p, 'Team', 'Invite a teammate', 'team'),
  reputation: (p) => shotSettingsTab(p, 'Reputation', 'Overall reputation', 'reputation'),
};
const only = process.env.HELP_SHOTS_ONLY?.split(',').map((name) => name.trim());

try {
  for (const [name, shot] of Object.entries(SHOTS)) {
    if (!only || only.includes(name)) await shot(page);
  }
} catch (err) {
  const debugPath = path.join(OUT, '..', 'help-screenshots-error.png');
  await page.screenshot({ path: debugPath }).catch(() => {});
  console.error(`Failed on ${page.url()} — see ${debugPath} (delete it afterwards)\n`, err.message);
  process.exitCode = 1;
}

console.log('\nSizes for SHOT_SIZE:');
for (const [src, [w, h]] of Object.entries(sizes)) console.log(`  '${src}': [${w}, ${h}],`);
if (Object.keys(radii).length) console.log('Modal corners (CSS px, for MODAL_RADIUS):', radii);
if (errors.length) console.log('page errors:', errors);
await browser.close();
