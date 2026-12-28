import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';

/**
 * What a page shows (its tab, search, filters), kept in the address, so coming back to it finds it as it was left:
 * `const [shown, show] = useAddress({ show: 'all', q: '' })`, and `show({ q: 'ana' })` changes only that. The
 * defaults stay out of the address; `show({ q: '' })` therefore takes it out again.
 */
export function useAddress(defaults) {
  const [params, setParams] = useSearchParams();
  const read = (from) => Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, from.get(key) ?? value]));
  const change = (next) => setParams((prev) => {
    const all = { ...read(prev), ...next };
    return Object.fromEntries(Object.entries(all).filter(([key, value]) => value && value !== defaults[key]));
  }, { replace: true });
  return [read(params), change];
}

/** A search field that answers once the typing stops: [what is in the field, set it]. */
export function useTypedSearch(query, onSearch) {
  const [typed, setTyped] = useState(query);
  useEffect(() => {
    const next = typed.trim();
    if (next === query) return undefined;
    const timer = setTimeout(() => onSearch(next), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only what is typed starts it
  }, [typed]);
  return [typed, setTyped];
}

/** AdminTable's sort, as text in the address: { id: 'name', dir: 'asc' } is "name-asc". */
export const sortText = (sort) => (sort ? `${sort.id}-${sort.dir}` : '');
export const parseSort = (text) => {
  const [, id, dir] = /^(\w+)-(asc|desc)$/.exec(text) || [];
  return id ? { id, dir } : null;
};

/** Goes along (as the link's state) to the page a list opens, so that its way back leads to the list as it was. */
export function useListPlace() {
  const { pathname, search } = useLocation();
  return { list: pathname + search };
}
/** The way back to the list at `path`: as it was, for whoever came from it. */
export function useWayBack(path) {
  const list = useLocation().state?.list;
  return list?.split('?')[0] === path ? list : path;
}
