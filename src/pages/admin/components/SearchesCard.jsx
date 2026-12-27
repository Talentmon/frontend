import { Fragment, useEffect, useState } from 'react';
import { dateTime, getCompanySearches, shortDate } from '../adminApi';
import { searchInWords } from '../searchWords';
import AdminLoadError from './AdminLoadError';
import CompanyLink from './CompanyLink';
import '../companies/companies.scss';
import '../companies/companyPage.scss';
import './searchDemand.scss';

const FEW = 5; // as in the backend's admin-demand.service.ts

/**
 * The searches companies made with filters, newest first: everyone's, or one company's (`companyId`, on its own
 * page). The same filters again on the same day are one search. `empty` says it when there is none.
 */
const SearchesCard = ({ title, sub, period, companyId, empty }) => {
  const [foundNobody, setFoundNobody] = useState(false);
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = (page) => getCompanySearches({ period, companyId, foundNobody: foundNobody || undefined, page });
  const key = `${period}|${companyId}|${foundNobody}`;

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
      // Another period or filter meanwhile: this page belongs to a list that isn't on screen.
      setList((prev) => (prev.key === key ? { ...prev, ...next, items: [...prev.items, ...next.items.filter((s) => !prev.items.some((p) => p.id === s.id))] } : prev));
    } catch {
      setFailed(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const columns = companyId ? 3 : 4;
  return (
    <div className="card tbl-card mb">
      <div className="tbl-head">
        <div className="sd-head">
          <h3>{title}</h3>
          <div className="csub" style={{ margin: 0 }}>{sub}</div>
        </div>
        <button type="button" className={`sd-only${foundNobody ? ' on' : ''}`} aria-pressed={foundNobody} onClick={() => setFoundNobody((on) => !on)}>
          Only those that found nobody
        </button>
      </div>
      {failed && <div className="sd-failed"><AdminLoadError text="The searches couldn’t be loaded." onRetry={() => setAttempt((n) => n + 1)} /></div>}
      {!list && !failed && <p className="dir-empty">Loading…</p>}
      {list && (
        <div className={`tbl-scroll${list.key !== key ? ' refetching' : ''}`}>
          <table className={`sd-searches${companyId ? ' one' : ''}`}>
            <thead><tr>{!companyId && <th>Company</th>}<th>Looked for</th><th className="num">Found</th><th className="num">When</th></tr></thead>
            <tbody>
              {list.items.map((s) => (
                <tr key={s.id}>
                  {!companyId && <td><CompanyLink company={s.company}>{s.company.deletedAt && <span className="co-sub">deleted</span>}</CompanyLink></td>}
                  <td className="sd-words">
                    {searchInWords(s.filters).map(({ label, text }, i) => <Fragment key={label}>{i > 0 && ' · '}<i>{label}:</i> {text}</Fragment>)}
                  </td>
                  <td className="num"><span className={`run ${s.results === 0 ? 's' : s.results < FEW ? 'm' : ''}`}>{s.results === 0 ? 'Nobody' : s.results}</span></td>
                  <td className="num cp-when" title={dateTime(s.searchedAt)}>{shortDate(s.searchedAt)}</td>
                </tr>
              ))}
              {!list.items.length && <tr><td colSpan={columns} className="none">{foundNobody ? 'Every search found somebody.' : empty}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {list?.total > list?.items.length && (
        <div className="cp-foot">
          <span className="muted">{list.items.length} of {list.total}</span>
          <button type="button" className="btn-no" disabled={loadingMore} onClick={more}>{loadingMore ? 'Loading…' : 'Show more'}</button>
        </div>
      )}
    </div>
  );
};

export default SearchesCard;
