import { useEffect, useState } from 'react';

/**
 * A list that comes a page at a time: `load(page)` answers with { items, total, page }. `key` says what `load` reads (a
 * period, a filter, an order): when it changes, the list starts over, and the old rows stay meanwhile (`stale`).
 */
export default function usePagedList(load, key) {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let current = true;
    load(1)
      .then((data) => { if (current) { setList({ key, ...data }); setFailed(false); } })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `load` reads what `key` holds
  }, [key, attempt]);

  const more = async () => {
    setLoadingMore(true);
    try {
      const next = await load(list.page + 1);
      // Another period, filter or order meanwhile: this page belongs to a list that isn't on screen.
      setList((prev) => (prev.key === key ? { ...prev, ...next, items: [...prev.items, ...next.items.filter((row) => !prev.items.some((p) => p.id === row.id))] } : prev));
    } catch {
      setFailed(true);
    } finally {
      setLoadingMore(false);
    }
  };

  return { list, stale: !!list && list.key !== key, failed, loadingMore, more, retry: () => setAttempt((n) => n + 1) };
}
