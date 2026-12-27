// The lists candidates and companies choose from: skills, industries and
// certificates. They live in the database, where the admin edits them
// (Settings → Catalogs), and come in one request (GET /catalog), loaded once per
// visit and kept here, so forms, filters and skill matching read them without an
// await. Languages, countries and currencies are fixed and stay in their own files.
import { useEffect, useSyncExternalStore } from 'react';
import apiClient from 'lib/apiClient';

const lower = (value) => String(value || '').trim().toLowerCase();
const unique = (names) => [...new Set(names)];
const names = (entries) => entries.map((entry) => entry.name);

// skillCategories: [name] · skills: [{ name, categories, aliases?, everydayForms? }]
// industries: [{ name, subIndustries }] · certificationFamilies: [name]
// certifications: [{ name, issuer, families, aliases? }]
const EMPTY = { skillCategories: [], skills: [], industries: [], certificationFamilies: [], certifications: [] };

// status: idle → loading → ready (or error, tried again on the next use).
let state = { status: 'idle', catalog: EMPTY };
let request = null;
const listeners = new Set();

const setState = (next) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The lists as they are now; empty until they are loaded. */
export const getCatalog = () => state.catalog;

/**
 * Fetches the lists once; later calls share the same request. Rejects when they
 * can't be loaded: for a page that can't do its job without them (a form with a
 * required industry), next to the page's own data.
 */
export function loadCatalog() {
  if (state.status === 'ready') return Promise.resolve(state.catalog);
  if (!request) {
    setState({ ...state, status: 'loading' });
    request = apiClient
      .get('/catalog')
      .then(({ data }) => {
        setState({ status: 'ready', catalog: { ...EMPTY, ...data } });
        return state.catalog;
      })
      .catch((err) => {
        setState({ ...state, status: 'error' });
        throw err;
      })
      .finally(() => {
        request = null;
      });
  }
  return request;
}

/**
 * The lists, for a page that works without them too (filters over a list that is
 * already shown): empty at first, then the page renders again with them. After a
 * failed load the next page that uses them tries again.
 */
export function useCatalog() {
  const { catalog } = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (state.status === 'idle' || state.status === 'error') loadCatalog().catch(() => {});
  }, []);
  return catalog;
}

// ---- Skills ----
export const skillCategoryNames = () => getCatalog().skillCategories;

/** The skills in any of `categories` (all of them when none is picked), A–Z. */
export const skillNames = ({ categories = [] } = {}) =>
  names(getCatalog().skills.filter((skill) => !categories.length || skill.categories.some((name) => categories.includes(name))));

// ---- Industries: only for search, never shown on a CV ----
export const industryNames = () => names(getCatalog().industries);

export const subIndustryNames = (industryName) =>
  getCatalog().industries.find((industry) => industry.name === industryName)?.subIndustries || [];

// ---- Certificates ----
export const certificationFamilyNames = () => getCatalog().certificationFamilies;

/** The certificates of any of `issuers` in any of `families` (none picked = any), A–Z. */
export const certificationNames = ({ issuers = [], families = [] } = {}) =>
  names(
    getCatalog().certifications.filter(
      (cert) => (!issuers.length || issuers.includes(cert.issuer)) && (!families.length || cert.families.some((name) => families.includes(name)))
    )
  );

/** Who issues a certificate in any of `families` (none picked = any), A–Z. */
export const issuerNames = ({ families = [] } = {}) =>
  unique(
    getCatalog()
      .certifications.filter((cert) => !families.length || cert.families.some((name) => families.includes(name)))
      .map((cert) => cert.issuer)
  ).sort((a, b) => a.localeCompare(b));

/** The list's spelling of a typed issuer, if it is there. */
export const findIssuer = (typed) => issuerNames().find((name) => lower(name) === lower(typed));

const formsOf = (cert) => [cert.name, ...(cert.aliases || [])].map(lower);
const findCertification = (typed) =>
  getCatalog().certifications.find((cert) => lower(cert.name) === lower(typed)) ||
  getCatalog().certifications.find((cert) => formsOf(cert).includes(lower(typed)));

/** Who issues a typed certificate, if it is in the list. */
export const issuerOf = (typed) => findCertification(typed)?.issuer;

/** Every spelling a certificate goes by, lowercased (just the typed one when it isn't in the list). */
export const certificationForms = (name) => {
  const cert = findCertification(name);
  return cert ? formsOf(cert) : [lower(name)];
};
