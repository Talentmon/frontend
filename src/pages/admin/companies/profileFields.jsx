import { COMPANY_SIZE_LABEL } from '../adminApi';

// Basic + Contact information, in the order of the company's settings page. `group` and `icon` are for the
// Company profile card on the company's own page.
// `signals` marks the rows a match highlights on the Possible matches tab.
export const PROFILE_FIELDS = [
  { key: 'name', group: 'company', icon: 'Building2', label: 'Company name', signals: ['NAME'] },
  { key: 'email', group: 'contact', icon: 'Mail', label: 'Company email', signals: ['EMAIL', 'EMAIL_DOMAIN'] },
  { key: 'foundedYear', group: 'company', icon: 'Clock', label: 'Year founded', signals: ['FOUNDED_YEAR'] },
  { key: 'industry', group: 'company', icon: 'Layers', label: 'Industry', signals: ['INDUSTRY'] },
  { key: 'size', group: 'company', icon: 'Users', label: 'Company size', signals: ['SIZE'], format: (v) => (v ? `${COMPANY_SIZE_LABEL[v]} employees` : null) },
  { key: 'location', group: 'address', icon: 'MapPin', label: 'City', signals: ['CITY'] },
  { key: 'country', group: 'address', icon: 'Globe', label: 'Country', signals: ['COUNTRY'] },
  { key: 'hiringCountries', group: 'address', icon: 'Users', label: 'Hires in', signals: [], format: (v) => v?.join(', ') },
  { key: 'address', group: 'address', icon: 'MapPin', label: 'Address', signals: ['ADDRESS'] },
  { key: 'registrationNumber', group: 'address', icon: 'Flag', label: 'Registration number', signals: ['REGISTRATION_NUMBER'] },
  { key: 'pib', group: 'address', icon: 'Percent', label: 'Tax ID', signals: ['TAX_ID'] },
  { key: 'contactEmail', group: 'contact', icon: 'Mail', label: 'Contact email', signals: ['EMAIL', 'EMAIL_DOMAIN'] },
  { key: 'phone', group: 'contact', icon: 'Phone', label: 'Phone', signals: ['PHONE'] },
  { key: 'linkedinUrl', group: 'contact', icon: 'Link2', label: 'LinkedIn', signals: ['LINKEDIN'], link: true },
  { key: 'website', group: 'contact', icon: 'Globe', label: 'Website', signals: ['WEBSITE'], link: true },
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
