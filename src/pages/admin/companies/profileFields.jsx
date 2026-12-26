import { COMPANY_SIZE_LABEL } from '../adminApi';

// Basic + Contact information, in the order of the company's settings page.
// `signals` marks the rows a match highlights on the Possible matches tab.
export const PROFILE_FIELDS = [
  { key: 'name', label: 'Company name', signals: ['NAME'] },
  { key: 'email', label: 'Company email', signals: ['EMAIL', 'EMAIL_DOMAIN'] },
  { key: 'foundedYear', label: 'Year founded', signals: ['FOUNDED_YEAR'] },
  { key: 'industry', label: 'Industry', signals: ['INDUSTRY'] },
  { key: 'size', label: 'Company size', signals: ['SIZE'], format: (v) => (v ? `${COMPANY_SIZE_LABEL[v]} employees` : null) },
  { key: 'location', label: 'City', signals: ['CITY'] },
  { key: 'country', label: 'Country', signals: ['COUNTRY'] },
  { key: 'address', label: 'Address', signals: ['ADDRESS'] },
  { key: 'registrationNumber', label: 'Registration number', signals: ['REGISTRATION_NUMBER'] },
  { key: 'pib', label: 'Tax ID', signals: ['TAX_ID'] },
  { key: 'contactEmail', label: 'Contact email', signals: ['EMAIL', 'EMAIL_DOMAIN'] },
  { key: 'phone', label: 'Phone', signals: ['PHONE'] },
  { key: 'linkedinUrl', label: 'LinkedIn', signals: ['LINKEDIN'], link: true },
  { key: 'website', label: 'Website', signals: ['WEBSITE'], link: true },
];

export const fieldValue = (field, company) => {
  const raw = company[field.key];
  const value = field.format ? field.format(raw) : raw;
  if (value === null || value === undefined || value === '') return <span className="muted">—</span>;
  if (field.link) {
    const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    return <a href={href} target="_blank" rel="noreferrer">{value}</a>;
  }
  return String(value);
};
