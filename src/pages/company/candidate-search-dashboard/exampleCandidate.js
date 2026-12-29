import { candidateToFrontend, revealedToFrontend } from './candidateSearchApi';

// One made-up candidate, the same person as on the landing page, shown on Search before there is anybody else (PrelaunchSearch, StartSearch).
// In the shape the backend sends a CV in, so the card and the drawer treat it like a real one.

const EXPERIENCES = [
  {
    id: 'example-job-1',
    role: 'Senior React Engineer',
    company: 'Example Software Inc.',
    startDate: '2022-03-01T00:00:00.000Z',
    endDate: null,
    location: 'San Francisco',
    description: 'Owns the component library and the core dashboard. Leads a team of four on migrating the app to TypeScript.',
    tags: ['React', 'TypeScript', 'Node.js', 'GraphQL'],
  },
  {
    id: 'example-job-2',
    role: 'Frontend Engineer',
    company: 'Example Shop Ltd.',
    startDate: '2020-09-01T00:00:00.000Z',
    endDate: '2022-02-01T00:00:00.000Z',
    location: 'San Francisco',
    description: 'Rebuilt the checkout flow for an e-commerce platform and cut bundle size by 40%.',
    tags: ['React', 'Redux', 'Webpack'],
  },
  {
    id: 'example-job-3',
    role: 'Junior Developer',
    company: 'Example Agency',
    startDate: '2019-06-01T00:00:00.000Z',
    endDate: '2020-08-01T00:00:00.000Z',
    location: 'Sacramento',
    description: 'Built internal tools and marketing sites for clients at a small agency.',
    tags: ['JavaScript', 'CSS'],
  },
];

const CV = {
  id: 'example',
  anonCode: 'EXAMPLE',
  roleTitle: 'Senior React Engineer',
  location: 'San Francisco',
  country: 'United States',
  yearsExperience: 7,
  status: 'ACTIVE',
  match: 94,
  customSections: [
    {
      id: 'example-summary',
      type: 'summary',
      kind: 'TEXT',
      title: 'Summary',
      textContent:
        'Senior engineer with seven years building and scaling React/TypeScript front ends, most of it owning a shared component library end to end. Comfortable pairing with design and shipping across the stack when the team needs it.',
    },
  ],
  skills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'Redux', 'Webpack'].map((name) => ({ id: `example-${name}`, name })),
  education: [
    {
      id: 'example-education',
      degree: 'BSc, Computer Science',
      school: 'University of California, Berkeley',
      level: 'BACHELORS',
      startDate: '2015-09-01T00:00:00.000Z',
      endDate: '2019-05-01T00:00:00.000Z',
    },
  ],
  languages: [
    { id: 'example-en', name: 'English', level: 'Native' },
    { id: 'example-de', name: 'German', level: 'A2' },
  ],
  certifications: [
    { id: 'example-aws', name: 'AWS Certified Developer', issuer: 'Amazon Web Services', issueDate: '2026-06-01T00:00:00.000Z', expirationDate: '2029-06-01T00:00:00.000Z' },
  ],
  preferences: {
    mode: 'REMOTE',
    type: 'FULL_TIME',
    noticeNum: 2,
    noticeUnit: 'WEEK',
    salaryCurrency: 'USD',
    salaryPeriod: 'YEAR',
    salariesPerYear: 12,
    salaryNetMonth: 8300,
    salaryGrossMonth: 12500,
    salaryNetYear: 99600,
    salaryGrossYear: 150000,
  },
};

/** As companies see it before the unlock: like the backend, without the employers' names. */
export const EXAMPLE_CANDIDATE = candidateToFrontend({
  ...CV,
  experiences: EXPERIENCES.map(({ company: _company, ...job }) => job),
});

/** After it: the name, the contact details and the employers. */
export const EXAMPLE_UNLOCKED = {
  ...EXAMPLE_CANDIDATE,
  ...revealedToFrontend({
    ...CV,
    experiences: EXPERIENCES,
    name: 'Michael Carter',
    email: 'michael.carter@proton.me',
    phone: '+1 415 555 0142',
    linkedin: 'https://www.linkedin.com/in/michaelcarter-dev',
  }),
};
