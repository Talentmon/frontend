/**
 * What a company registration number looks like, by country: every country has a register of its own. A copy of
 * REGISTRATION_NUMBER_RULES in the backend's registration-number.ts, which is what really decides; this one is for
 * the hint and the error under the field. A country that isn't here takes any number.
 * `format` is tested on the number without spaces, dots, dashes and slashes, in capitals; `shape` reads on from "it has …".
 */
export const REGISTRATION_NUMBER_RULES = {
  Albania: { format: /^[A-Z]\d{8}[A-Z]$/, shape: '8 digits between two letters (NUIS)' },
  Australia: { format: /^(\d{9}|\d{11})$/, shape: '9 digits (ACN) or 11 (ABN)' },
  Austria: { format: /^(FN)?\d{1,6}[A-Z]$/, shape: 'up to 6 digits and a letter, like FN 123987 a' },
  Belgium: { format: /^\d{10}$/, shape: '10 digits, starting with 0 or 1' },
  'Bosnia and Herzegovina': { format: /^\d{8,13}$/, shape: '13 digits (JIB)' },
  Bulgaria: { format: /^\d{9}(\d{4})?$/, shape: '9 digits (EIK)' },
  Canada: { format: /^[A-Z]{0,2}\d{6,10}$/, shape: '6 to 10 digits' },
  Croatia: { format: /^\d{8,11}$/, shape: '8 or 9 digits (MBS), or 11 (OIB)' },
  Cyprus: { format: /^[A-Z]{0,2}\d{3,7}$/, shape: 'HE and up to 7 digits' },
  Czechia: { format: /^\d{8}$/, shape: '8 digits (IČO)' },
  Denmark: { format: /^(DK)?\d{8}$/, shape: '8 digits (CVR)' },
  Estonia: { format: /^\d{8}$/, shape: '8 digits' },
  Finland: { format: /^\d{8}$/, shape: '8 digits, like 1234567-9 (Y-tunnus)' },
  France: { format: /^\d{9}(\d{5})?$/, shape: '9 digits (SIREN)' },
  Germany: { format: /(HRA|HRB|GNR|GSR|PR|VR)\d{1,6}/, shape: 'HRB or HRA and up to 6 digits, like HRB 98765 Berlin' },
  Greece: { format: /^\d{9,12}$/, shape: '12 digits (GEMI)' },
  Hungary: { format: /^(\d{8}|\d{10,11})$/, shape: '10 digits, like 01-09-123987' },
  Iceland: { format: /^\d{10}$/, shape: '10 digits (kennitala)' },
  India: { format: /^([A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}|[A-Z]{3}\d{4})$/, shape: '21 letters and digits (CIN), or 7 (LLPIN)' },
  Ireland: { format: /^\d{3,7}$/, shape: 'up to 7 digits (CRO)' },
  Italy: { format: /^(\d{11}|[A-Z]{2}\d{5,7}|[A-Z0-9]{16})$/, shape: '11 digits (codice fiscale), or a REA number' },
  Latvia: { format: /^\d{11}$/, shape: '11 digits' },
  Lithuania: { format: /^(\d{7}|\d{9})$/, shape: '9 digits' },
  Luxembourg: { format: /^[A-Z]\d{1,6}$/, shape: 'B and up to 6 digits' },
  Malta: { format: /^[A-Z]{1,3}\d{3,6}$/, shape: 'C and up to 6 digits' },
  Moldova: { format: /^\d{13}$/, shape: '13 digits (IDNO)' },
  Montenegro: { format: /^\d{7,11}$/, shape: '8 digits' },
  Netherlands: { format: /^\d{8}$/, shape: '8 digits (KVK)' },
  'New Zealand': { format: /^(\d{13}|\d{5,8})$/, shape: '13 digits (NZBN), or up to 8' },
  'North Macedonia': { format: /^\d{7}$/, shape: '7 digits (EMBS)' },
  Norway: { format: /^\d{9}$/, shape: '9 digits' },
  Poland: { format: /^(\d{9,10}|\d{14})$/, shape: '10 digits (KRS), or 9 (REGON)' },
  Portugal: { format: /^\d{9}$/, shape: '9 digits (NIPC)' },
  Romania: { format: /^((RO)?\d{2,10}|[JFC]\d{7,14})$/, shape: 'up to 10 digits (CUI), or a J number' },
  Serbia: { format: /^\d{8}$/, shape: '8 digits (matični broj)' },
  Singapore: { format: /^[A-Z0-9]{9,10}$/, shape: '9 or 10 letters and digits (UEN)' },
  Slovakia: { format: /^\d{8}$/, shape: '8 digits (IČO)' },
  Slovenia: { format: /^\d{7}(\d{3})?$/, shape: '7 digits (matična številka)' },
  Spain: { format: /^[A-Z0-9]\d{7}[A-Z0-9]$/, shape: '9 letters and digits (NIF)' },
  Sweden: { format: /^(\d{10}|\d{12})$/, shape: '10 digits' },
  Switzerland: { format: /^(CHE)?\d{9}$/, shape: 'CHE and 9 digits' },
  Ukraine: { format: /^(\d{8}|\d{10})$/, shape: '8 digits (EDRPOU)' },
  'United Kingdom': { format: /^(?=.{8}$)[A-Z]{0,2}\d{5,8}[A-Z]?$/, shape: '8 characters, like 09876123 or SC987612' },
  'United States': { format: /^[A-Z0-9]{5,15}$/, shape: '9 digits (EIN), or the file number from your state' },
};

const SEQUENCE = '01234567890123456789';
const MIN_LENGTH = 3;

/** Typed only to get past the field: 00000000, 11111111, 12345678, 87654321, or no digits at all. */
const isMadeUp = (key) => {
  const digits = key.replace(/\D/g, '');
  if (!digits || key.length < MIN_LENGTH) return true;
  if (/^0+$/.test(digits) || (digits.length >= 4 && /^(\d)\1+$/.test(digits))) return true;
  return digits.length >= 6 && (SEQUENCE.includes(digits) || [...SEQUENCE].reverse().join('').includes(digits));
};

/** What is wrong with the number; null when nothing is. An empty one is the required field's business. */
export const registrationNumberProblem = (country, value) => {
  if (!value?.trim()) return null;
  const key = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (isMadeUp(key)) return 'This isn’t a real registration number.';
  const rule = REGISTRATION_NUMBER_RULES[country];
  return !rule || rule.format.test(key) ? null : `This isn’t a registration number from ${country}: there it has ${rule.shape}.`;
};

/** The line under the empty field: what to look for. */
export const registrationNumberHint = (country) => {
  if (!country) return 'The number your company has in your country’s business register.';
  const rule = REGISTRATION_NUMBER_RULES[country];
  return rule ? `In ${country}: ${rule.shape}.` : `The number your company has in the business register of ${country}.`;
};
