import { Fragment, useEffect, useState } from 'react';
import { dateTime, getCompanySearches, shortDate } from '../adminApi';
import { searchInWords } from '../searchWords';
import AdminLoadError from './AdminLoadError';
import AdminTable from './AdminTable';
import CompanyLink from './CompanyLink';
import FoundCount from './FoundCount';
import { CardHead, Check, MoreFoot } from './PageParts';

const COMPANY = {
  id: 'company',
  label: 'Company',
  width: '24%',
  sortBy: true,
  cell: (s) => <CompanyLink company={s.company}>{s.company.deletedAt && <span className="sub">deleted</span>}</CompanyLink>,
};
const COLUMNS = [
  {
    id: 'filters',
    label: 'Looked for',
    width: '48%',
    cell: (s) => searchInWords(s.filters).map(({ label, text }, i) => <Fragment key={label}>{i > 0 && ' · '}<span className="muted">{label}:</span> {text}</Fragment>),
  },
  { id: 'found', label: 'Found', right: true, desc: true, sortBy: true, cell: (s) => <FoundCount n={s.results} /> },
  { id: 'when', label: 'When', desc: true, sortBy: true, cell: (s) => <span className="nowrap" title={dateTime(s.searchedAt)}>{shortDate(s.searchedAt)}</span> },
];

/**
 * The searches companies made with filters, newest first: everyone's, or one company's (`companyId`, on its own
 * page). The same filters again on the same day are one search. `empty` says it when there is none.
 */
const SearchesCard = ({ id, icon, title, sub, period, companyId, empty }) => {
  const [foundNobody, setFoundNobody] = useState(false);
  const [sort, setSort] = useState(null);
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = (page) => getCompanySearches({ period, companyId, foundNobody: foundNobody || undefined, sort, page });
  const key = [period, companyId, foundNobody, sort?.id, sort?.dir].join('|');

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
      setList((prev) => (prev.key === key ? { ...prev, ...next, items: [...prev.items, ...next.items.filter((s) => !prev.items.some((p) => p.id === s.id))] } : prev));
    } catch {
      setFailed(true);
    } finally {
      setLoadingMore(false);
    }
  };

  // The one that has none at all is told so; the filter would have nothing to choose from.
  const none = list && !list.items.length && !foundNobody;
  return (
    <section className="card" id={id}>
      <CardHead icon={icon} title={title} sub={!none && sub}>
        {list && !none && <Check checked={foundNobody} onChange={setFoundNobody}>Only those that found nobody</Check>}
      </CardHead>
      {failed && <div className="card-body"><AdminLoadError text="The searches couldn’t be loaded." onRetry={() => setAttempt((n) => n + 1)} /></div>}
      {list && (
        <div className={`fading${list.key !== key ? ' refetching' : ''}`}>
          <AdminTable
            label={title}
            columns={companyId ? COLUMNS : [COMPANY, ...COLUMNS]}
            rows={list.items}
            sort={sort}
            onSort={setSort}
            presorted
            size={companyId ? 'narrow' : undefined}
            empty={foundNobody ? 'Every search found somebody.' : empty}
            emptyIcon={foundNobody ? 'CircleCheck' : 'Search'}
          />
        </div>
      )}
      {list?.total > list?.items.length && <MoreFoot shown={list.items.length} total={list.total} loading={loadingMore} onMore={more} />}
    </section>
  );
};

export default SearchesCard;
