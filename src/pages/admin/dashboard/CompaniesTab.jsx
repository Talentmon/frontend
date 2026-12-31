import { useEffect, useState } from 'react';
import ContentSwap from 'components/ui/ContentSwap';
import Select from 'components/ui/Select';
import { COMPANY_STATUS, getCompanies, num } from '../adminApi';
import AdminLoadError from '../components/AdminLoadError';
import AdminTable from '../components/AdminTable';
import { MONEY_COLUMNS } from '../components/moneyColumns';
import { FilterBar, PageLoading, SearchField, Strip } from '../components/PageParts';
import { parseSort, sortText, useTypedSearch } from '../listAddress';

const AT_ONCE = 50;

/** The status filter's options, with how many companies have each. counts: { all, active, low, … }. */
const statusOptions = (counts) => [
  { value: 'all', label: `All statuses${counts ? ` (${num(counts.all)})` : ''}` },
  ...Object.entries(COMPANY_STATUS).map(([value, { label }]) => ({ value, label: `${label}${counts ? ` (${num(counts[value])})` : ''}` })),
];

/** Every company as a customer, over all time. The search, status and order are in the page's address (`shown`, `show`). */
const CompaniesTab = ({ shown, show }) => {
  const [list, setList] = useState(null); // the answer, with the search, status and order it is for
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [typed, setTyped] = useTypedSearch(shown.q, (q) => show({ q }));
  const { q, status, sort } = shown;
  const key = [q, status, sort].join('|');

  useEffect(() => {
    let current = true;
    getCompanies({ search: q, status: status === 'all' ? '' : status, sort: parseSort(sort), limit: AT_ONCE })
      .then((data) => { if (current) { setList({ key, ...data }); setFailed(false); } })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
  }, [q, status, sort, key, attempt]);

  const summary = list?.summary;
  const of = summary?.byStatus;
  return (
    <ContentSwap id="companies" className="stack" fallback={<PageLoading kind="board" />}>
      {(list || failed) && <>
      {failed && <AdminLoadError text="The companies couldn’t be loaded." onRetry={() => setAttempt((n) => n + 1)} />}

      <Strip
        cells={[
          { icon: 'Building2', label: 'Total companies', value: num(summary?.totalCompanies), hint: of ? `${num(of.active + of.low + of.empty)} active · ${num(of.never)} never bought` : '—' },
          { icon: 'Users', tone: 'blue', label: 'HR seats (logins)', value: num(summary?.hrSeatsTotal), hint: `${num(summary?.avgSeatsPerCompany)} avg / company` },
          { icon: 'Star', label: 'Avg company rating', value: summary?.avgRating ? summary.avgRating.toFixed(1) : '—', hint: 'of 5' },
          { icon: 'CircleCheck', tone: 'green', label: 'Companies rated', value: num(summary?.companiesRated), hint: `of ${num(summary?.totalCompanies)}` },
        ]}
      />

      <FilterBar>
        <SearchField label="Search companies…" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <Select className="pick" aria-label="Status" value={status} onChange={(next) => show({ status: next })} options={statusOptions(of && { all: summary.totalCompanies, ...of })} />
      </FilterBar>

      {list && (
        <div className={`stack fading${!failed && list.key !== key ? ' refetching' : ''}`}>
          <div className="showing">
            <span>
              {list.total > list.items.length
                ? `Showing ${num(list.items.length)} of ${num(list.total)} companies. Search to find the others.`
                : `Showing ${num(list.items.length)} of ${num(summary.totalCompanies)} companies`}
            </span>
            <span className="small">Click a column name to sort by it</span>
          </div>
          <AdminTable
            label="All companies"
            size="wide"
            columns={MONEY_COLUMNS}
            rows={list.items}
            sort={parseSort(sort)}
            onSort={(next) => show({ sort: sortText(next) })}
            presorted
            opens={(c) => `/admin/companies/${c.id}`}
            empty="No companies found."
            emptyIcon="Building2"
          />
        </div>
      )}
      </>}
    </ContentSwap>
  );
};

export default CompaniesTab;
