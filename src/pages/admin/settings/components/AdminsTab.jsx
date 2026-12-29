import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import LiveList from 'components/ui/LiveList';
import Select from 'components/ui/Select';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import { FieldError } from 'pages/company/company-profile-settings/components/FormBits';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { inviteAdmin, updateAdminRole, removeAdmin, ROLE_LABEL } from '../../adminApi';
import s from '../settings.module.scss';

const roleOption = (role) => ({ value: role, label: ROLE_LABEL[role] });
const ALL_ROLES = ['OWNER', 'ADMIN', 'ANALYST'].map(roleOption);
// Nobody is added as an Owner: make them one in their row afterwards.
const NEW_ADMIN_ROLES = ['ADMIN', 'ANALYST'].map(roleOption);

const ROLES = [
  { role: 'OWNER', icon: 'Crown', text: 'Full access, including prices and admins.' },
  { role: 'ADMIN', icon: 'UserCog', text: 'Works with companies, reviews, suggestions and support. Can’t change prices or admins.' },
  { role: 'ANALYST', icon: 'Eye', text: 'Sees every admin page. Can’t change anything except their own account.' },
];

const messageOf = (err, fallback) => {
  const message = err?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
};

/** Who can open the admin, as the company's Team tab: the people, adding one, and what each role can do. */
const AdminsTab = ({ admins, onAdminsChange, me, fireToast }) => {
  const [confirmDialog, askConfirm] = useConfirmDialog();
  const [busyId, setBusyId] = useState(null);
  const [removing, setRemoving] = useState(false); // the busy row's own button turns, not only fades
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('ADMIN');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState('');
  const addedTimer = useRef(null);
  useEffect(() => () => clearTimeout(addedTimer.current), []);

  const isOwner = me.role === 'OWNER';

  const handleRoleChange = async (admin, next) => {
    if (next === admin.role) return;
    const who = admin.name || admin.email;
    if (next === 'OWNER') {
      const ok = await askConfirm({
        title: `Make ${who} an Owner?`,
        message: 'They get full access: prices, admins and your own access too.',
        confirmLabel: 'Make Owner',
      });
      if (!ok) return;
    }
    setBusyId(admin.userId);
    try {
      const updated = await updateAdminRole(admin.userId, next);
      onAdminsChange((prev) => prev.map((a) => (a.userId === admin.userId ? { ...a, role: updated.role } : a)));
      fireToast(`${who} is now ${ROLE_LABEL[updated.role]}`);
    } catch (err) {
      fireToast(messageOf(err, 'Could not change the role — please try again.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (admin) => {
    const ok = await askConfirm({
      title: 'Remove admin access?',
      message: `${admin.email} can no longer open the admin pages.`,
      confirmLabel: 'Remove access',
      tone: 'danger',
      icon: 'UserMinus',
    });
    if (!ok) return;
    setBusyId(admin.userId);
    setRemoving(true);
    try {
      await removeAdmin(admin.userId);
      onAdminsChange((prev) => prev.filter((a) => a.userId !== admin.userId));
      fireToast(`${admin.email} removed`);
    } catch (err) {
      fireToast(messageOf(err, 'Could not remove admin — please try again.'), 'error');
    } finally {
      setBusyId(null);
      setRemoving(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.');
      return;
    }
    setAdding(true);
    try {
      const created = await inviteAdmin({ email: address, role });
      onAdminsChange((prev) => [...prev, { ...created, email: address }]);
      setEmail('');
      setError('');
      setJustAdded(address);
      clearTimeout(addedTimer.current);
      addedTimer.current = setTimeout(() => setJustAdded(''), 4000);
    } catch (err) {
      setError(messageOf(err, 'Could not add the admin — please try again.'));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.card}>
        <SectionHead icon="Users" title="Admins" subtitle="People who can open the admin pages." />

        <LiveList as="ul" className={styles.memberList} aria-label="Admins">
          {admins.map((admin) => {
            const isYou = admin.userId === me.userId;
            const busy = busyId === admin.userId;
            const who = admin.name || admin.email || '';
            return (
              <li className={styles.teamRow} key={admin.userId}>
                <span className={`${styles.teamAvatar} ${admin.role === 'OWNER' ? styles.owner : ''}`} aria-hidden="true">
                  {who.trim().charAt(0).toUpperCase() || '?'}
                </span>
                <div className={styles.teamInfo}>
                  <div className={styles.teamName}>
                    <span className={styles.teamNameText}>{who}</span>
                    {isYou && <span className={styles.youTag}>(you)</span>}
                  </div>
                  {admin.name && <div className={styles.teamEmail}>{admin.email}</div>}
                </div>
                <div className={styles.teamBadges}>
                  {isOwner && !isYou ? (
                    <>
                      <Select
                        className={s.roleSelect}
                        aria-label={`Role of ${who}`}
                        options={ALL_ROLES}
                        value={admin.role}
                        disabled={busy}
                        onChange={(next) => handleRoleChange(admin, next)}
                      />
                      <button
                        type="button"
                        className={styles.teamRemove}
                        title="Remove admin access"
                        aria-label={`Remove ${who}`}
                        disabled={busy}
                        onClick={() => handleRemove(admin)}
                      >
                        {busy && removing
                          ? <Icon name="Loader2" size={15} strokeWidth={2.2} className={styles.spin} />
                          : <Icon name="Trash2" size={15} strokeWidth={2.2} />}
                      </button>
                    </>
                  ) : (
                    <span className={`${styles.roleBadge} ${admin.role === 'OWNER' ? styles.owner : ''}`}>
                      {ROLE_LABEL[admin.role] || admin.role}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </LiveList>
      </div>

      {isOwner ? (
        <div className={styles.card}>
          <SectionHead icon="UserPlus" title="Add an admin" subtitle="They open the admin with their own login." />

          {/* noValidate: our own message under the field, not the browser's bubble (as every other form). */}
          <form className={styles.inviteRow} onSubmit={handleAdd} noValidate>
            <div className={styles.field}>
              <label className={styles.flabel} htmlFor="adminEmail">Email</label>
              <div className={styles.inputIcon}>
                <Icon name="Mail" size={16} />
                <input
                  id="adminEmail"
                  className={error ? `${styles.finput} ${styles.finvalid}` : styles.finput}
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  aria-invalid={!!error}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                />
              </div>
            </div>
            <div className={styles.field}>
              <span className={styles.flabel}>Role</span>
              <Select aria-label="Role" options={NEW_ADMIN_ROLES} value={role} onChange={setRole} />
            </div>
            <button type="submit" className={styles.btnGold} disabled={adding}>
              <Icon name="UserPlus" size={16} strokeWidth={2.2} />{adding ? 'Adding…' : 'Add admin'}
            </button>
          </form>

          <FieldError>{error}</FieldError>
          {justAdded && !error && (
            <p className={styles.okMsg} role="status">
              <Icon name="Check" size={14} strokeWidth={2.6} />
              {justAdded} is now an admin
            </p>
          )}

          <ul className={styles.bullets}>
            <li>They must have signed in to Talentmon at least once: this gives access to a login that exists, it doesn’t create one.</li>
            <li>A company or candidate account can’t be made an admin.</li>
            <li>No email is sent, so let them know yourself.</li>
          </ul>
        </div>
      ) : (
        <div className={styles.readOnlyNote}>
          <Icon name="Lock" size={15} />
          Only the Owner can add or remove admins and change their roles.
        </div>
      )}

      <div className={styles.card}>
        <SectionHead icon="ShieldCheck" title="What each role can do" subtitle="Prices and admins stay with the Owner." />
        <ul className={styles.devList}>
          {ROLES.map((r) => (
            <li className={styles.devRow} key={r.role}>
              <span className={styles.devIcon} aria-hidden="true"><Icon name={r.icon} size={18} /></span>
              <div className={styles.devMain}>
                <div className={styles.devTitle}>{ROLE_LABEL[r.role]}</div>
                <div className={styles.devMeta}>{r.text}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {confirmDialog}
    </div>
  );
};

export default AdminsTab;
