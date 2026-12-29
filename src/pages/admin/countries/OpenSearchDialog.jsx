import { useCallback, useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { BoneRows } from 'components/ui/Skeleton';
import { count, errorText, getWaitingCompanies, openSearch, shortDate } from '../adminApi';
import { doubtsText } from '../companies/doubts';
import AdminDialog from '../components/AdminDialog';
import dialog from '../components/adminDialog.module.scss';
import { number, reached } from './numbers';
import styles from './openSearch.module.scss';

// More of them than this only on request: a country can have hundreds.
const PAGE = 50;

const Company = ({ company, gets, disabled, onChange }) => (
  <li className={styles.company}>
    <label>
      <input type="checkbox" checked={gets} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <b>{company.name}</b>
        <span className={dialog.said}>{company.country} · {company.registrationNumber} · joined {shortDate(company.createdAt)}</span>
        {company.doubts.length > 0 && <span className={styles.doubt}><b>Possibly fake.</b> It has {doubtsText(company.doubts)}.</span>}
      </span>
    </label>
    <a href={`/admin/companies/${company.id}`} target="_blank" rel="noreferrer" title="Open its page in a new tab" aria-label={`Open ${company.name} in a new tab`}><Icon name="ExternalLink" size={16} /></a>
  </li>
);

/**
 * Opens Search in `country`, or everywhere without one, after a look at the companies that waited: each gets 1 free
 * Credit but the ones unticked here. In a country that is open already (`alreadyOpen`) only the Credits are left, for
 * those that finished their profile since. If the list changes meanwhile the server refuses, and the new one is shown.
 */
const OpenSearchDialog = ({ country, alreadyOpen, numbers, onClose, onDone }) => {
  const [list, setList] = useState(null); // { key, companies }
  const [out, setOut] = useState([]); // ids of the ones that don't get it
  const [limit, setLimit] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => getWaitingCompanies(country)
    .then((next) => {
      setList(next);
      setOut((ids) => ids.filter((id) => next.companies.some((c) => c.id === id)));
    })
    .catch((err) => setError(errorText(err, 'The waiting companies couldn’t be loaded. Close this and try again.'))), [country]);
  useEffect(() => { load(); }, [load]);

  const companies = list?.companies || [];
  const getting = companies.length - out.length;

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await openSearch({ country, leaveOut: out, key: list.key }));
    } catch (err) {
      setError(errorText(err, 'That didn’t work. Please try again.'));
      if (err?.response?.status === 409) await load();
      setBusy(false);
    }
  };

  const where = country ? `in ${country}` : 'everywhere';
  const text = alreadyOpen
    ? [`These companies finished their profile after Search had opened in ${country}. Untick the ones that shouldn’t get the free Credit: they keep Search all the same.`]
    : [
      country
        ? `Companies that hire in ${country} can search, unlock and buy Credits right away. They see everyone from the open countries, and from the others whoever works remotely or would relocate.`
        : 'Talentmon goes live: every company can search, unlock and buy Credits right away, and sees candidates from every country.',
      !reached(numbers) && `${country || 'The whole world'} has ${number(numbers.cvs)} of the ${number(numbers.goal)} CVs you aim for.`,
      companies.length > 0 && 'Untick the companies that shouldn’t get the free Credit. Search opens for them too.',
    ];

  return (
    <AdminDialog
      icon={alreadyOpen ? 'Gift' : 'Rocket'}
      title={alreadyOpen ? `Free Credits in ${country}` : `Open Search ${where}?`}
      text={text}
      confirmLabel={busy ? 'Saving…' : alreadyOpen ? (getting ? `Give ${count(getting, 'free Credit')}` : 'Give none') : `Open ${country || 'everywhere'}`}
      confirmDisabled={!list}
      busy={busy}
      error={error}
      onConfirm={save}
      onClose={onClose}
    >
      <ContentSwap id="waiting" fallback={!error && <Skeleton part label="Loading the waiting companies…"><BoneRows rows={3} icon={18} h={52} /></Skeleton>}>
        {list && (companies.length > 0 ? (
          <div>
            <p className={styles.total} role="status"><b>{count(companies.length, 'company', 'companies')} waiting</b> · {getting === companies.length ? (getting === 1 ? 'it gets' : 'all get') : getting === 0 ? 'none gets' : `${getting} ${getting === 1 ? 'gets' : 'get'}`} 1 free Credit</p>
            <ul className={styles.companies} aria-label="Who gets the free Credit" tabIndex={-1}>
              {companies.slice(0, limit).map((company) => (
                <Company
                  key={company.id}
                  company={company}
                  gets={!out.includes(company.id)}
                  disabled={busy}
                  onChange={(gets) => setOut((ids) => (gets ? ids.filter((id) => id !== company.id) : [...ids, company.id]))}
                />
              ))}
              {companies.length > limit && (
                <li><button type="button" className={styles.more} onClick={() => setLimit(limit + PAGE)}>Show more ({companies.length - limit})</button></li>
              )}
            </ul>
          </div>
        ) : (
          <p className={dialog.said}>No company is waiting for the free Credit.</p>
        ))}
      </ContentSwap>
    </AdminDialog>
  );
};

export default OpenSearchDialog;
