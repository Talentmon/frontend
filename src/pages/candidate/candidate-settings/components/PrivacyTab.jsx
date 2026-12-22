import { useCallback, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import { Hint } from 'pages/company/company-profile-settings/components/FormBits';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import {
  listBlockedCompanies,
  listBlockOptions,
  blockCompany,
  removeBlockedCompany,
  listHiddenEmployers,
  addHiddenEmployer,
  removeHiddenEmployer,
  listMyUnlocks,
} from '../settingsApi';
import UnlockLogModal from './UnlockLogModal';
import s from '../styles/settings.module.scss';

// The last card: the legal pages, also on the Help page (Terms and privacy). The Refund
// Policy is about credits, so it's on the company side only.
const LEGAL = [
  { href: '/terms-of-service', icon: 'ScrollText', title: 'Terms of Service', text: 'The rules for using Talentmon' },
  { href: '/privacy-policy', icon: 'ShieldCheck', title: 'Privacy Policy', text: 'What we collect, why, and your rights' },
];

/**
 * Every company can find the candidate except their current employer (from the
 * CV, listed here with the employers to hide from) and the ones blocked here.
 * Then the log of companies that unlocked the profile. Every change saves at once.
 */
const PrivacyTab = ({ fireToast, cvEmployer }) => {
  const [blocked, setBlocked] = useState([]);
  const [companies, setCompanies] = useState(null);
  const [employers, setEmployers] = useState([]);
  const [empInput, setEmpInput] = useState('');
  const [empBusy, setEmpBusy] = useState(false);
  const [unlocks, setUnlocks] = useState(null);
  const [showUnlockLog, setShowUnlockLog] = useState(false);

  useEffect(() => {
    listBlockedCompanies().then(setBlocked).catch(() => {});
    listBlockOptions().then(setCompanies).catch(() => setCompanies([]));
    listHiddenEmployers().then(setEmployers).catch(() => {});
    listMyUnlocks().then(setUnlocks).catch(() => setUnlocks([]));
  }, []);

  const companyOptions = useMemo(() => (companies || []).map((c) => ({ value: c.id, label: c.name })), [companies]);
  const blockedIds = blocked.filter((b) => b.companyId).map((b) => b.companyId);

  const block = async (companyId) => {
    const name = companies?.find((c) => c.id === companyId)?.name || '';
    const temp = { id: `pending-${companyId}`, companyId, companyName: name };
    setBlocked((p) => [...p, temp]);
    try {
      const row = await blockCompany(companyId);
      setBlocked((p) => p.map((b) => (b === temp ? row : b)));
    } catch {
      setBlocked((p) => p.filter((b) => b !== temp));
      fireToast(`Could not block ${name || 'that company'} — please try again.`, 'error');
    }
  };

  const unblock = async (row) => {
    setBlocked((p) => p.filter((b) => b !== row));
    try {
      await removeBlockedCompany(row.id);
    } catch {
      setBlocked((p) => [...p, row]);
      fireToast('Could not unblock — please refresh and try again.', 'error');
    }
  };

  // The dropdown ticks the blocked companies: a new tick blocks, an untick unblocks.
  const onPick = (next) => {
    next.filter((id) => !blockedIds.includes(id)).forEach(block);
    blocked.filter((b) => b.companyId && !next.includes(b.companyId) && !b.id.startsWith('pending-')).forEach(unblock);
  };

  // The CV's current employer is hidden from as well; it's changed in the CV, not here.
  const fromCv = (cvEmployer || '').trim();
  const sameName = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

  const addEmployer = async () => {
    const v = empInput.trim();
    if (!v || empBusy) return;
    if (fromCv && sameName(v, fromCv)) {
      fireToast(`${fromCv} is already hidden — it's your current employer in My CV.`);
      setEmpInput('');
      return;
    }
    setEmpBusy(true);
    try {
      const row = await addHiddenEmployer(v);
      setEmployers((p) => [...p, row]);
      setEmpInput('');
    } catch {
      fireToast('Could not add employer — please try again.', 'error');
    } finally {
      setEmpBusy(false);
    }
  };

  const removeEmployer = async (id) => {
    setEmployers((p) => p.filter((e) => e.id !== id));
    try {
      await removeHiddenEmployer(id);
    } catch {
      fireToast('Could not remove — please refresh and try again.', 'error');
    }
  };

  const unlockCount = unlocks?.length ?? 0;
  const closeUnlockLog = useCallback(() => setShowUnlockLog(false), []);

  return (
    <div className={styles.stack}>
      {/* Blocked companies — a dropdown of every company, each pick a removable pill below it */}
      <div className={styles.card}>
        <SectionHead icon="Ban" title="Blocked companies" subtitle="These companies can never find you in search." />
        <div className={styles.field}>
          <label className={styles.flabel} htmlFor="blockedCompanies">Companies to block</label>
          <Select
            id="blockedCompanies"
            multiple
            searchable
            loading={companies === null}
            value={blockedIds}
            onChange={onPick}
            options={companyOptions}
            placeholder="Find a company…"
            multipleLabel={(count) => `${count} companies blocked`}
          />
          {blocked.length > 0 ? (
            <div className={styles.benChips}>
              {blocked.map((row) => {
                const name = row.companyName || row.blockedDomain;
                return (
                  <span key={row.id} className={styles.benChip}>
                    {name}
                    <button type="button" className={styles.benChipX} aria-label={`Unblock ${name}`} onClick={() => unblock(row)}>
                      <Icon name="X" size={12} strokeWidth={2.6} />
                    </button>
                  </span>
                );
              })}
            </div>
          ) : (
            <Hint>A blocked company can't see you in search, and you come off its saved candidates. One that already unlocked you keeps what it unlocked.</Hint>
          )}
        </div>
      </div>

      <div className={styles.card}>
        <SectionHead
          icon="BriefcaseBusiness"
          title="Current employers you're hiding from"
          subtitle="These companies will never see that you're job hunting, regardless of your availability status."
        />
        {(fromCv || employers.length > 0) && (
          <ul className={s.rowList}>
            {fromCv && (
              <li className={s.listRow}>
                <span className={s.listIcon}><Icon name="Building2" size={17} /></span>
                <span className={s.listName}>
                  {fromCv}
                  <span className={s.fromCv}>Current employer in My CV</span>
                </span>
                <Link
                  to="/candidate-profile"
                  className={styles.teamIconBtn}
                  aria-label={`Change ${fromCv} in My CV`}
                  title="Change it in My CV"
                >
                  <Icon name="Pencil" size={16} />
                </Link>
              </li>
            )}
            {employers.map((e) => (
              <li key={e.id} className={s.listRow}>
                <span className={s.listIcon}><Icon name="Building2" size={17} /></span>
                <span className={s.listName}>{e.employerName}</span>
                <button
                  type="button"
                  className={styles.teamIconBtn}
                  aria-label={`Stop hiding from ${e.employerName}`}
                  title="Remove"
                  onClick={() => removeEmployer(e.id)}
                >
                  <Icon name="Trash2" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className={`${styles.inputAction} ${s.addRow}`}>
          <div className={styles.inputIcon}>
            <Icon name="BriefcaseBusiness" size={16} />
            <input
              className={styles.finput}
              aria-label="Employer to hide from"
              placeholder={fromCv || employers.length ? 'Add another employer' : 'Add an employer'}
              value={empInput}
              onChange={(e) => setEmpInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addEmployer()}
            />
          </div>
          <button type="button" className={styles.btnSm} style={{ height: 42 }} disabled={empBusy || !empInput.trim()} onClick={addEmployer}>
            Add
          </button>
        </div>
      </div>

      <div className={styles.card}>
        <SectionHead icon="ScrollText" title="Unlock log" subtitle="The companies that unlocked your profile, and when." />
        <div className={s.actionRow}>
          <div className={styles.switchText}>
            <b>{unlocks === null ? 'Loading…' : unlockCount === 0 ? 'No unlocks yet' : `${unlockCount} ${unlockCount === 1 ? 'company' : 'companies'} unlocked you`}</b>
            <span>{unlockCount > 0 ? `The last one on ${format(new Date(unlocks[0].unlockedAt), 'd MMM yyyy')}.` : 'A company that unlocks you shows up here.'}</span>
          </div>
          <button type="button" className={styles.btnSm} disabled={unlocks === null} onClick={() => setShowUnlockLog(true)}>
            <Icon name="ScrollText" size={15} />
            View
          </button>
        </div>
      </div>

      <div className={styles.card}>
        <SectionHead icon="Scale" title="Terms and privacy" subtitle="The rules of Talentmon and how we look after your data." />
        <ul className={s.rowList}>
          {LEGAL.map((doc) => (
            <li key={doc.href} className={s.listRow}>
              <a className={s.legalLink} href={doc.href} target="_blank" rel="noopener noreferrer">
                <span className={s.listIcon}><Icon name={doc.icon} size={17} /></span>
                <span className={s.listName}>
                  {doc.title}
                  <span className={s.rowSub}>{doc.text}</span>
                </span>
                <Icon name="ArrowUpRight" size={18} />
              </a>
            </li>
          ))}
        </ul>
      </div>

      {showUnlockLog && <UnlockLogModal rows={unlocks || []} onClose={closeUnlockLog} />}
    </div>
  );
};

export default PrivacyTab;
