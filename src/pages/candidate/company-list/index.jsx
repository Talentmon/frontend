import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import ContentSwap from 'components/ui/ContentSwap';
import Select from 'components/ui/Select';
import Skeleton, { Bone, BoneLines, BoneValue } from 'components/ui/Skeleton';
import Unfold from 'components/ui/Unfold';
import { cn } from 'utils/cn';
import RatingStars from '../my-ratings/components/RatingStars';
import { listCompanies, getCompanyFilterOptions, companyToListCard } from '../companiesApi';
import styles from './styles/companyList.module.scss';

// Companies, per the 2026-12-13 "CandCompanies" design: three columns, twelve
// companies a page ("Load more companies" adds the next twelve).
const PAGE_SIZE = 12;

const RATING_OPTIONS = [
  { value: '4+', label: '4+' },
  { value: '3-4', label: '3–4' },
  { value: '2-3', label: '2–3' },
  { value: '1-2', label: '1–2' },
  { value: '<1', label: '< 1' },
];

const SALARY_OPTIONS = [
  { value: 'above90', label: 'Honored above 90%' },
  { value: '80-90', label: 'Honored 80–90%' },
  { value: '60-80', label: 'Honored 60–80%' },
  { value: '40-60', label: 'Honored 40–60%' },
  { value: 'below40', label: 'Honored below 40%' },
];

// "Recommended" is the backend's own order when no sort is sent.
const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'asc', label: 'Name A–Z' },
  { value: 'desc', label: 'Name Z–A' },
];

// Same thresholds as the company page: red at 60% and below, amber under 85%.
const wageTone = (pct) => (pct <= 60 ? 'red' : pct < 85 ? 'amber' : 'green');

const plural = (n, one, many) => (n === 1 ? one : many);

// What a picked filter shows on its button.
const sizeLabel = (option, where) => (where === 'trigger' ? `${option.label} employees` : option.label);
const ratingLabel = (option, where) => (where === 'trigger' ? <>Rating <strong>{option.label}</strong></> : option.label);
const sortLabel = (option, where) =>
  where === 'trigger' ? <><span className={styles.pillMuted}>Sort</span> <strong>{option.label}</strong></> : option.label;

const SearchIcon = () => (
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </svg>
);

const ShieldIcon = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l7.5 3v5.6c0 4.4-3.1 8.1-7.5 9.4-4.4-1.3-7.5-5-7.5-9.4V6z" />
    <path d="M9 12.2l2.1 2.1L15.2 10" />
  </svg>
);

const PinIcon = () => (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
    <circle cx="12" cy="11" r="2.2" />
  </svg>
);

const PeopleIcon = () => (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" />
    <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 13.9c1.9.6 3 2.4 3 5.1" />
  </svg>
);

const LockIcon = () => (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

const ArrowIcon = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const ChevronIcon = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

const CheckIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" fill="#2E9E63" />
    <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CompanyCard = ({ c }) => {
  const hasSalary = typeof c.minWageRate === 'number';
  return (
    <Link to={`/company-details/${c.id}`} className={styles.card}>
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <span className={styles.logo} style={{ background: c.color }} aria-hidden="true">{c.initial}</span>
          <div className={styles.nameBox}>
            <h2 className={styles.name} title={c.name}>{c.name}</h2>
            {c.industry && <span className={styles.industry}>{c.industry}</span>}
          </div>
          {c.mine ? (
            <span className={cn(styles.chip, styles.mine)} title="Your employer can't see your profile">
              <LockIcon />Your employer
            </span>
          ) : c.hiring ? (
            <span className={cn(styles.chip, styles.hiring)}>
              <span className={styles.hiringDot} aria-hidden="true" />Hiring
            </span>
          ) : null}
        </div>

        {(c.location || c.sizeLabel) && (
          <div className={styles.meta}>
            {c.location && (
              <span className={styles.metaItem} title={c.location}><PinIcon /><span>{c.location}</span></span>
            )}
            {c.sizeLabel && (
              <span className={cn(styles.metaItem, styles.metaSize)}><PeopleIcon /><span>{c.sizeLabel} employees</span></span>
            )}
          </div>
        )}

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Company rating</span>
            {c.rated ? (
              <span className={styles.ratingRow}>
                <span className={styles.statNum}>{c.rating.toFixed(1)}</span>
                <RatingStars value={c.rating} size={12} />
              </span>
            ) : (
              <span className={styles.statNone}>No ratings yet</span>
            )}
          </div>
          <div className={cn(styles.stat, styles.statSalary, hasSalary && styles[wageTone(c.minWageRate)])}>
            <span className={styles.statLabel}>Salary minimum honored</span>
            {hasSalary ? (
              <span className={styles.salaryRow}>
                <span className={styles.statNum}>{c.minWageRate}%</span>
                <span className={styles.bar} aria-hidden="true"><span style={{ width: `${c.minWageRate}%` }} /></span>
              </span>
            ) : (
              <span className={styles.statNone}>No data yet</span>
            )}
          </div>
        </div>
      </div>

      <span className={styles.view}>
        View company
        <span className={styles.arrow}><ArrowIcon /></span>
      </span>
    </Link>
  );
};

const CompaniesLoading = () => (
  <Skeleton label="Loading companies…" className={styles.grid}>
    {Array.from({ length: PAGE_SIZE }, (_, i) => (
      <div key={i} className={cn(styles.card, styles.cardLoading)}>
        <div className={styles.cardTop}>
          <Bone w={50} h={50} r={15} />
          <BoneLines widths={[['62%', '40%'], ['74%', '34%'], ['54%', '46%']][i % 3]} />
        </div>
        <Bone w="66%" />
        <Bone h={76} r={14} />
      </div>
    ))}
  </Skeleton>
);

const CompanyList = () => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [location, setLocation] = useState('');
  const [industry, setIndustry] = useState('');
  const [size, setSize] = useState('');
  const [minRating, setMinRating] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [sortOrder, setSortOrder] = useState('recommended');

  const [filterOptions, setFilterOptions] = useState({ locations: [], industries: [], sizes: [] });
  const [companies, setCompanies] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  // null until the first answer, so the count never flashes "0 companies".
  const [total, setTotal] = useState(null);
  // Which filters the cards are for: while others load, the old cards stay, faded.
  const [loadedKey, setLoadedKey] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    getCompanyFilterOptions().then(setFilterOptions).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const query = {
    search: debouncedSearch || undefined,
    location: location || undefined,
    industry: industry || undefined,
    size: size || undefined,
    minRating: minRating || undefined,
    salaryRange: salaryRange || undefined,
    sort: sortOrder === 'recommended' ? undefined : sortOrder,
    limit: PAGE_SIZE,
  };
  const queryKey = JSON.stringify(query);
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    let stale = false;
    setLoadedKey(null);
    listCompanies({ ...query, page: 1 })
      .then((data) => {
        if (stale) return;
        setCompanies(data.items.map(companyToListCard));
        setPage(1);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setFailed(false);
      })
      .catch(() => { if (!stale) setFailed(true); })
      .finally(() => { if (!stale) setLoadedKey(queryKey); });
    return () => { stale = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, reload]);

  const loadMore = () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    listCompanies({ ...query, page: nextPage })
      .then((data) => {
        setCompanies((prev) => [...prev, ...data.items.map(companyToListCard)]);
        setPage(nextPage);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  const resetFilters = () => {
    setSearch('');
    setLocation('');
    setIndustry('');
    setSize('');
    setMinRating('');
    setSalaryRange('');
  };

  const filtered = search || location || industry || size || minRating || salaryRange;

  // One filter button; warm once something is picked.
  const filterProps = (value, onChange, placeholder) => ({
    className: cn(styles.pill, value && styles.pillOn),
    value,
    onChange,
    placeholder,
    'aria-label': placeholder,
    clearable: true,
    fitOptions: true,
  });

  return (
    <div className={styles.page}>
      <title>Companies · Talentmon</title>

      <main className={styles.main}>
        <header className={styles.head}>
          <div className={styles.headText}>
            <h1 className={styles.title}>Companies on Talentmon</h1>
            <div className={styles.intro}>
              <p className={styles.live}>
                <span className={styles.liveDot} aria-hidden="true" />
                <span>These employers are <strong>actively sourcing</strong> here.</span>
              </p>
              <p className={styles.notice}>
                <span className={styles.noticeIcon}><ShieldIcon /></span>
                <span>Any of them could discover your profile, <strong>except the one you work for</strong>.</span>
              </p>
            </div>
          </div>
          {(total !== null || !failed) && (
            <BoneValue ready={total !== null} w={84} className={styles.count}>
              <strong>{total}</strong> {plural(total, 'company', 'companies')}
            </BoneValue>
          )}
        </header>

        <div className={styles.filters}>
          <label className={styles.search}>
            <SearchIcon />
            <span className={styles.srOnly}>Search companies</span>
            <input
              type="search"
              placeholder="Search companies by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className={styles.pills}>
            <Select
              {...filterProps(location, setLocation, 'Location')}
              options={filterOptions.locations.map((loc) => ({ value: loc, label: loc }))}
            />
            <Select
              {...filterProps(industry, setIndustry, 'Industry')}
              options={filterOptions.industries.map((ind) => ({ value: ind, label: ind }))}
            />
            <Select {...filterProps(size, setSize, 'Size')} options={filterOptions.sizes} renderLabel={sizeLabel} />
            <Select
              {...filterProps(minRating, setMinRating, 'Rating')}
              listClassName={styles.ratingList}
              options={RATING_OPTIONS}
              renderLabel={ratingLabel}
            />
            <Select {...filterProps(salaryRange, setSalaryRange, 'Candidate salary')} options={SALARY_OPTIONS} />
            <span className={styles.divider} aria-hidden="true" />
            <Select
              className={styles.pill}
              value={sortOrder}
              onChange={setSortOrder}
              aria-label="Sort companies"
              options={SORT_OPTIONS}
              renderLabel={sortLabel}
              fitOptions
            />
          </div>
        </div>

        <ContentSwap id={failed ? 'failed' : queryKey} fallback={<CompaniesLoading />}>
        {loading ? null : failed ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}><SearchIcon /></span>
            <h2 className={styles.emptyTitle}>Couldn’t load the companies</h2>
            <p className={styles.emptyText}>Check your connection and try again.</p>
            <button type="button" className={styles.moreBtn} onClick={() => setReload((n) => n + 1)}>Try again</button>
          </div>
        ) : companies.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}><SearchIcon /></span>
            <h2 className={styles.emptyTitle}>{filtered ? 'No companies match your filters' : 'No companies yet'}</h2>
            {filtered && (
              <>
                <p className={styles.emptyText}>Try another name or fewer filters.</p>
                <button type="button" className={styles.moreBtn} onClick={resetFilters}>Clear filters</button>
              </>
            )}
          </div>
        ) : (
          <Unfold key={queryKey} when={page}>
            <div className={styles.grid}>
              {companies.map((c) => <CompanyCard key={c.id} c={c} />)}
            </div>
            {totalPages > 1 && (
              <div className={styles.more}>
                {page < totalPages ? (
                  <button type="button" className={styles.moreBtn} disabled={loadingMore} onClick={loadMore}>
                    {loadingMore ? 'Loading…' : 'Load more companies'}
                    <ChevronIcon />
                  </button>
                ) : (
                  <span className={styles.allShown}><CheckIcon />You’ve seen all companies</span>
                )}
              </div>
            )}
          </Unfold>
        )}
        </ContentSwap>
      </main>
    </div>
  );
};

export default CompanyList;
