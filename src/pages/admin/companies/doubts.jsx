import { Link } from 'react-router';
import { Badge } from '../components/PageParts';

// Why a company may be a fake one: it shares something with another company, or its registration number can't be
// right. A mark only: an admin looks it up in its country's register (company-doubts.ts on the backend).
// A doubt: { reason, companies: [{ id, name }] it shares that with }.

const SHARED = {
  REGISTRATION_NUMBER: 'the same registration number as',
  EMAIL_DOMAIN: 'the same email domain as',
  WEBSITE: 'the same website as',
};
const NUMBER = 'a registration number that can’t be right';
const NAMED = 3;

const andMore = (companies) => (companies.length > NAMED ? ` and ${companies.length - NAMED} more` : '');

/** What it has, after "It has". */
export const doubtsText = (doubts) =>
  doubts.map(({ reason, companies }) => (SHARED[reason] ? `${SHARED[reason]} ${companies.slice(0, NAMED).map((c) => c.name).join(', ')}${andMore(companies)}` : NUMBER)).join('; ');

export const PossiblyFake = ({ doubts }) => (
  <Badge dot tone="red" title={`It has ${doubtsText(doubts)}`}>Possibly fake</Badge>
);

/** The same in a sentence, with links to the other companies. */
export const DoubtsText = ({ doubts }) => (
  <>
    It has{' '}
    {doubts.map(({ reason, companies }, i) => (
      <span key={reason}>
        {i > 0 && (i === doubts.length - 1 ? ', and ' : ', ')}
        {SHARED[reason] || NUMBER}
        {companies.slice(0, NAMED).map((c, j) => (
          <span key={c.id}>{j ? ', ' : ' '}<Link className="link" to={`/admin/companies/${c.id}`}>{c.name}</Link></span>
        ))}
        {andMore(companies)}
      </span>
    ))}
    .
  </>
);

const EU = ['Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands', 'Poland', 'Portugal', 'Romania', 'Slovakia', 'Slovenia', 'Spain', 'Sweden'];

/** Where to look a company up: { name, href }; null for a country whose register we have no link to. */
export const registerOf = ({ country, registrationNumber }) => {
  if (country === 'Serbia') return { name: 'the APR', href: 'https://www.apr.gov.rs/' };
  if (country === 'United Kingdom') {
    const number = (registrationNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return { name: 'Companies House', href: `https://find-and-update.company-information.service.gov.uk/company/${number}` };
  }
  if (EU.includes(country)) {
    return {
      name: 'the EU’s business registers',
      href: 'https://e-justice.europa.eu/topics/registers-business-insolvency-land/business-registers-search-company-eu/general-information-find-company_en',
    };
  }
  return null;
};
