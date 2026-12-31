import { companyToDetails, companyToListCard, companyVisual, reviewToFrontend } from 'pages/candidate/companiesApi';

// The made-up candidate and companies this page shows the app with, in the shapes the app gives them.
// Emily is one person all the way down: the card, the CV, the unlock window and her salary in it.
// Nothing here leads to a real person: example.com is set aside for examples.

const SALARY = { net: 3200, gross: 4600, currency: 'EUR' };

export const EMILY = {
  name: 'Emily Bennett',
  initials: 'EB',
  role: 'Product Designer',
  years: 5,
  location: 'London, United Kingdom',
  // As contactGroups makes them, without the links.
  contacts: [
    [{ key: 'email', icon: 'mail', text: 'emily.bennett@example.com' }],
    [{ key: 'linkedin', icon: 'linkedin', text: 'LinkedIn' }],
  ],
  sections: [
    {
      id: 'prefs',
      kind: 'prefs',
      data: {
        mode: 'Hybrid',
        type: 'Full-time',
        salaryNet: SALARY.net,
        salaryGross: SALARY.gross,
        salaryCurrency: SALARY.currency,
        salaryPeriod: 'month',
        noticeNum: 2,
        noticeUnit: 'week',
      },
    },
    {
      id: 'summary',
      kind: 'text',
      title: 'Summary',
      text: 'Product designer with 5 years of experience crafting clean, usable interfaces for fintech and SaaS teams. I love design systems, fast iteration, and decisions backed by user research.',
    },
    {
      id: 'experience',
      kind: 'list',
      schema: 'experience',
      title: 'Experience',
      entries: [
        {
          id: 'job-1',
          role: 'Product Designer',
          company: 'Nordwave',
          location: 'London',
          start: '03/2024',
          end: 'Present',
          desc: 'Lead designer on the core dashboard. Built and maintained the design system, led usability testing, and cut new-feature design time by 40%.',
          tags: ['Figma', 'Design Systems', 'User Research', 'Prototyping'],
        },
        {
          id: 'job-2',
          role: 'UX Designer',
          company: 'Beacon',
          location: 'London',
          start: '09/2022',
          end: '02/2024',
          desc: 'Owned end-to-end flows for the mobile app, from research to handoff. Launched an onboarding redesign that lifted activation by 18%.',
          tags: ['Figma', 'Wireframing', 'Mobile UX'],
        },
        {
          id: 'job-3',
          role: 'Junior Designer',
          company: 'Forge Labs',
          location: 'London',
          start: '10/2021',
          end: '08/2022',
          desc: 'Supported brand and UI work across web projects. First hands-on experience with component-based design.',
          tags: ['UI Design', 'Webflow'],
        },
      ],
    },
    {
      id: 'education',
      kind: 'list',
      schema: 'education',
      title: 'Education',
      entries: [
        { id: 'edu-1', degree: 'BA, Graphic Design', school: 'University of the Arts London', location: 'London', start: '09/2018', end: '06/2021' },
      ],
    },
    {
      id: 'skills',
      kind: 'skill',
      title: 'Skills',
      entries: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Usability Testing', 'Wireframing', 'Accessibility', 'HTML & CSS'].map((name) => ({ name })),
    },
    {
      id: 'languages',
      kind: 'lang',
      title: 'Languages',
      entries: [
        { id: 'lang-1', name: 'English', level: 'Native' },
        { id: 'lang-2', name: 'German', level: 'B1' },
      ],
    },
    {
      id: 'certificates',
      kind: 'list',
      schema: 'certificates',
      title: 'Certificates',
      entries: [
        { id: 'cert-1', name: 'Google UX Design', issuer: 'Coursera', issueDate: '05/2022', doesNotExpire: true, credentialId: 'UXD-48213' },
      ],
    },
  ],
};

/** Emily as a company sees her before the unlock (the unlock window's candidate). */
export const EMILY_LOCKED = {
  position: EMILY.role,
  location: 'London',
  experience: EMILY.years,
  workArrangement: 'Hybrid',
  expectedSalary: { currency: SALARY.currency, netMonth: SALARY.net, grossMonth: SALARY.gross },
};

// ===== Companies (as the backend sends them) =====

const NORDWAVE = { id: 'nordwave', name: 'Nordwave', industry: 'Technology', location: 'London', sizeLabel: '51–200', rating: 4.6, totalReviews: 31, minWageRate: 90, hiring: true, mine: true };

const ATLAS = {
  id: 'atlas-co',
  name: 'Atlas & Co',
  industry: 'Professional Services',
  location: 'Manchester',
  hiringCountries: ['United Kingdom', 'Ireland'],
  workMode: 'HYBRID',
  flexibleHours: true,
  sizeLabel: '51–200',
  foundedYear: 2014,
  description:
    'We help mid-sized companies modernise the way they plan, buy and deliver. Small project teams, clients all over the UK and Ireland, and a mentor for everyone who joins.',
  benefits: ['Private health cover', '28 days off', 'Training budget'],
  address: '18 Deansgate',
  contactEmail: 'jobs@atlas-co.example',
  hiring: true,
  mine: false,
  rating: 4.2,
  totalReviews: 52,
  categoryRatings: { process: 4.1, comms: 4.3, culture: 4.4, benefits: 4.0 },
  benefitsCount: 44,
  hires: 34,
  recommendRate: 87,
  recommendCount: 41,
  recommendAnswered: 47,
  minWageRate: 96,
  minWageCount: 50,
};

const QUANTUM = { id: 'quantum', name: 'Quantum', industry: 'Technology', location: 'Dublin', sizeLabel: '201–1000', rating: 3.4, totalReviews: 18, minWageRate: 72, hiring: true };
const MERIDIAN = { id: 'meridian', name: 'Meridian', industry: 'Healthcare', location: 'Boston', sizeLabel: '201–1000', rating: 4.1, totalReviews: 27, minWageRate: 93, hiring: true };

export const COMPANIES = [NORDWAVE, ATLAS, QUANTUM, MERIDIAN].map(companyToListCard);

export const PROFILE = companyToDetails(ATLAS);

// The stars are the average of the four categories, as the app counts them.
export const REVIEWS = [
  {
    id: 'review-1',
    hired: true,
    roleTitle: 'Junior Consultant',
    department: 'Consulting',
    stars: 4.5,
    ratingProcess: 4,
    ratingComms: 5,
    ratingCulture: 5,
    ratingBenefits: 4,
    comment: 'Great mentorship from senior colleagues, I felt real progress within a few months.',
    minWageRespected: true,
    recommend: true,
    createdAt: '2026-12-09T12:00:00.000Z',
  },
  {
    id: 'review-2',
    hired: false,
    roleTitle: 'Business Analyst',
    department: 'Consulting',
    stars: 3.8,
    ratingProcess: 4,
    ratingComms: 4,
    ratingCulture: 4,
    ratingBenefits: 3,
    comment: 'Clear process and quick answers, but there was one interview round more than they had announced.',
    minWageRespected: true,
    recommend: true,
    createdAt: '2026-11-24T12:00:00.000Z',
    reply: {
      text: 'Thank you, that is fair. The extra round was our mistake, and we now send every candidate the full plan up front.',
      createdAt: '2026-11-26T12:00:00.000Z',
    },
    rejoinder: { text: 'Good to hear, thanks for answering.', createdAt: '2026-11-27T12:00:00.000Z' },
  },
].map(reviewToFrontend);

/** The company being rated, and the marks the form opens with: perfect ones, but the salary minimum wasn't honored. */
export const RATED = {
  company: { company: MERIDIAN.name, industry: MERIDIAN.industry, city: MERIDIAN.location, color: companyVisual(MERIDIAN.id, MERIDIAN.name).color },
  initialData: { cats: { process: 5, comms: 5, culture: 5, benefits: 5 }, minPay: false, recommend: null },
};
