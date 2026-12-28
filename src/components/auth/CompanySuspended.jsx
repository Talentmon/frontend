import { useCallback, useEffect, useState } from 'react';
import { useClerk } from '@clerk/react';
import { Link, useNavigate } from 'react-router';
import { format } from 'date-fns';
import { useCurrentUser } from '../../lib/CurrentUserContext';
import DeleteAccountModal from '../../pages/company/company-profile-settings/components/DeleteAccountModal';
import { deleteCompanyAccount } from '../../pages/company/company-profile-settings/companyApi';
import Icon from '../AppIcon';
import styles from './authStatus.module.scss';

/**
 * What a company Talentmon suspended gets instead of its pages (the backend refuses everything but support and
 * deleting the account): since when, why, and what it can do about it.
 */
const CompanySuspended = () => {
  const clerk = useClerk();
  const navigate = useNavigate();
  const { company, isCompanyOwner, refetch } = useCurrentUser();
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Let back in while this was open: the page comes back once the tab is looked at again.
  useEffect(() => {
    const look = () => refetch({ silent: true }).catch(() => {});
    window.addEventListener('focus', look);
    return () => window.removeEventListener('focus', look);
  }, [refetch]);

  const closeDelete = useCallback(() => {
    setDeleting(false);
    setError('');
  }, []);

  const deleteAccount = async (dto) => {
    setBusy(true);
    setError('');
    try {
      await deleteCompanyAccount(dto);
      await clerk.signOut();
      navigate('/');
    } catch (err) {
      setBusy(false);
      const { status, data } = err?.response || {};
      const known = (status === 400 || status === 429) && typeof data?.message === 'string';
      setError(known ? data.message : 'Could not delete account — please try again.');
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={`${styles.card} ${styles.wide}`}>
        <span className={`${styles.icon} ${styles.stop}`} aria-hidden="true"><Icon name="Ban" size={22} /></span>
        <h2>Your company&apos;s account is suspended</h2>
        <p>
          Talentmon suspended {company.name} on {format(new Date(company.suspendedAt), 'd MMMM yyyy')}. Until that changes, Search, the CVs you
          unlocked and your public profile are closed. Nothing was deleted, and your Credits stay on your balance.
        </p>
        {company.suspendedReason && (
          <div className={styles.reason}>
            <span>Reason</span>
            <b>{company.suspendedReason}</b>
          </div>
        )}
        <p>If you think this is a mistake, write to us.</p>
        <div className={styles.actions}>
          <Link className={styles.retry} to="/help#support"><Icon name="LifeBuoy" size={16} />Contact support</Link>
          <button type="button" className={styles.signOut} onClick={() => clerk.signOut({ redirectUrl: '/login' })}>Sign out</button>
        </div>
        {isCompanyOwner && <button type="button" className={styles.quiet} onClick={() => setDeleting(true)}>Delete the account</button>}
      </div>
      <DeleteAccountModal
        isVisible={deleting}
        companyName={company.name}
        onClose={closeDelete}
        onConfirm={deleteAccount}
        busy={busy}
        error={error}
        onEdit={() => setError('')}
      />
    </div>
  );
};

export default CompanySuspended;
