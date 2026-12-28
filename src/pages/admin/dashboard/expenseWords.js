// Mirrors the Expense enums on the backend; admin-profit.service.ts writes the same words into the Excel file.
export const CATEGORY = {
  HOSTING: { label: 'Hosting and domains', icon: 'Server' },
  SOFTWARE: { label: 'Software and tools', icon: 'Laptop' },
  MARKETING: { label: 'Marketing', icon: 'Megaphone' },
  PEOPLE: { label: 'People', icon: 'Users' },
  ACCOUNTING: { label: 'Accounting and legal', icon: 'Scale' },
  OFFICE: { label: 'Office and equipment', icon: 'Building2' },
  BANK: { label: 'Bank fees', icon: 'Landmark' },
  TAXES: { label: 'Taxes and contributions', icon: 'Percent' },
  OTHER: { label: 'Other', icon: 'Package' },
};
export const KIND = { FIXED: 'Fixed', VARIABLE: 'Variable' };
export const REPEAT = { ONCE: 'Once', MONTHLY: 'Every month', YEARLY: 'Every year' };

/** '2026-12-05' → '5 Dec 2026'. A calendar day, the same wherever it is read. */
export const dayLabel = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

/** '1250', '12.5' or '12,50' → cents. Null when it isn't an amount: '1.250' could be either, so it is asked for again. */
export const toCents = (text) => {
  const [, whole, part = ''] = /^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(text.trim()) || [];
  return whole === undefined ? null : Number(whole) * 100 + Number(part.padEnd(2, '0'));
};
