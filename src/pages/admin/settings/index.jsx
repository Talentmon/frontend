import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { scrollPageToTop } from 'components/ui/appScroll';
import { cn } from 'utils/cn';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import shell from 'styles/pageShell.module.scss';
import { useAdminBar } from '../components/AdminLayout';
import { getMe, getTypedCount, updateMe, listCreditPackages, listAdmins } from '../adminApi';
import AccountTab from './components/AccountTab';
import PackagesTab from './components/PackagesTab';
import AdminsTab from './components/AdminsTab';
import CatalogsTab from './components/CatalogsTab';
import s from './settings.module.scss';

// The company and candidate settings' look (header, side menu, cards), from the same stylesheet.
const TABS = [
  { id: 'account', name: 'Account settings', icon: 'Settings', description: 'Login, security, time zone' },
  { id: 'packages', name: 'Credit packages', icon: 'Coins', description: 'What companies pay' },
  { id: 'catalogs', name: 'Catalogs', icon: 'ListChecks', description: 'Skills, certificates, industries' },
  { id: 'admins', name: 'Admins & roles', icon: 'Users', description: 'Who can open the admin' },
];

const messageOf = (err, fallback) => {
  const message = err?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
};

const AdminSettings = () => {
  // A link can open a tab (?tab=catalogs); the address is then left plain, as on the company settings.
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(() => (TABS.some((tab) => tab.id === tabParam) ? tabParam : 'account'));
  useEffect(() => {
    if (!tabParam) return;
    if (TABS.some((tab) => tab.id === tabParam)) setActiveTab(tabParam);
    setSearchParams({}, { replace: true });
  }, [tabParam, setSearchParams]);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const headRef = useRef(null);

  const [loading, setLoading] = useState(true);
  // Couldn't be loaded: a message with Try again, never an empty form that Save would write.
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [me, setMe] = useState(null);
  const [packages, setPackages] = useState([]);
  const [admins, setAdmins] = useState([]);
  // Names in no catalog that more than one candidate typed: the number beside Catalogs.
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    getTypedCount().then(setTyped).catch(() => {});
  }, []);

  // The name waits for Save; language, time zone and 2FA save as they change.
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // The bar shows the name as it's typed here.
  useAdminBar({ name: name || undefined });

  const fireToast = useCallback((msg, tone = 'ok') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    Promise.all([getMe(), listCreditPackages(), listAdmins()])
      .then(([meRow, packageRows, adminRows]) => {
        if (cancelled) return;
        setMe(meRow);
        setName(meRow.name || '');
        setPackages(packageRows);
        setAdmins(adminRows);
      })
      .catch(() => { if (!cancelled) setLoadError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey]);

  // Another tab starts at its top, not at the scroll position the last one was left at.
  const firstTab = useRef(true);
  useEffect(() => {
    if (firstTab.current) {
      firstTab.current = false;
      return;
    }
    scrollPageToTop();
  }, [activeTab]);

  // The page header is sticky on desktop; the side menu sits right under it,
  // so it needs the header's real height (it grows when the button wraps).
  useEffect(() => {
    const head = headRef.current;
    if (!head) return undefined;
    const sync = () => head.parentElement?.style.setProperty('--settings-head-h', `${head.offsetHeight}px`);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(head);
    return () => observer.disconnect();
  }, [loading, loadError]);

  const savePrefs = async (patch) => {
    const before = Object.fromEntries(Object.keys(patch).map((key) => [key, me[key]]));
    setMe((m) => ({ ...m, ...patch }));
    try {
      await updateMe(patch);
    } catch (err) {
      // What is on the screen is what is saved.
      setMe((m) => ({ ...m, ...before }));
      fireToast(messageOf(err, 'Could not save — please try again.'), 'error');
    }
  };

  // Everything else is already saved; Save writes the name when it changed.
  const handleSave = async () => {
    const next = name.trim();
    if (next === (me.name || '')) {
      setName(next);
      fireToast('All changes are saved');
      return;
    }
    setIsSaving(true);
    try {
      const updated = await updateMe({ name: next });
      setMe((m) => ({ ...m, name: updated.name }));
      setName(updated.name || '');
      setAdmins((rows) => rows.map((a) => (a.userId === me.userId ? { ...a, name: updated.name } : a)));
      fireToast('Account settings saved');
    } catch (err) {
      fireToast(messageOf(err, 'Could not save — please try again.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const renderTab = () => {
    switch (activeTab) {
      case 'account':
        return (
          <AccountTab
            me={me}
            name={name}
            onNameChange={setName}
            onSavePrefs={savePrefs}
            onSave={handleSave}
            isSaving={isSaving}
            fireToast={fireToast}
          />
        );
      case 'packages':
        return <PackagesTab packages={packages} onPackagesChange={setPackages} isOwner={me.role === 'OWNER'} fireToast={fireToast} />;
      case 'catalogs':
        return <CatalogsTab canEdit={me.role !== 'ANALYST'} onTyped={setTyped} fireToast={fireToast} />;
      case 'admins':
        return <AdminsTab admins={admins} onAdminsChange={setAdmins} me={me} fireToast={fireToast} />;
      default:
        return null;
    }
  };

  if (loading || loadError) {
    return (
      <div className={styles.page}>
        <main className={shell.narrow} style={{ paddingBottom: '70px' }}>
          {loading ? (
            <p className={s.loading}>Loading your settings…</p>
          ) : (
            <div className={styles.loadError} role="alert">
              <Icon name="CloudOff" size={22} />
              <div>
                <h2>Couldn’t load your settings</h2>
                <p>Nothing was changed. Check your connection and try again.</p>
              </div>
              <button type="button" className={styles.btnPrimary} onClick={() => setReloadKey((k) => k + 1)}>
                Try again
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={shell.narrow} style={{ paddingBottom: '70px' }}>
        {/* Page Header — stays put on desktop while the cards scroll under it */}
        <div className={styles.head} ref={headRef}>
          <div>
            <h1>Settings</h1>
            <p>Your account, credit packages, what people choose from, and who can open the admin.</p>
          </div>

          {/* Desktop only: on phones/tablets the header scrolls away, so Account settings has its Save at the bottom.
              The other tabs save each change on its own. */}
          {activeTab === 'account' && (
            <div className={`${styles.headR} ${s.headSave}`}>
              <button type="button" className={`${styles.btnPrimary} ${styles.saveTop}`} onClick={handleSave} disabled={isSaving}>
                <Icon name="Save" size={16} />{isSaving ? 'Saving…' : 'Save'}
              </button>
            </div>
          )}
        </div>

        {/* Success/error message */}
        {toast && (
          <div className={cn(styles.successMsg, s.floating, toast.tone === 'error' && s.errorMsg)} role="status">
            <Icon name={toast.tone === 'error' ? 'AlertCircle' : 'CheckCircle'} size={20} />
            <span>{toast.msg}</span>
          </div>
        )}

        <div className={styles.layout}>
          {/* Phones and tablets: the sections as one dropdown showing the current one. */}
          <div className={styles.tabPicker}>
            <Select
              id="settings-section"
              aria-label="Settings section"
              listClassName={styles.tabPickerMenu}
              options={TABS.map((tab) => ({ value: tab.id, label: tab.name, icon: tab.icon, sub: tab.description }))}
              value={activeTab}
              onChange={setActiveTab}
              renderLabel={(option, where) => (
                <span className={styles.tabPickerOption}>
                  <span className={styles.navIcon}>
                    <Icon name={option?.icon} size={17} />
                  </span>
                  <span className={styles.tabPickerText}>
                    <b>{option?.label}</b>
                    {where === 'list' && <span>{option?.sub}</span>}
                  </span>
                </span>
              )}
            />
          </div>

          {/* Sidebar Navigation */}
          <nav className={styles.sidenav} aria-label="Settings sections">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`${styles.snav} ${activeTab === tab.id ? styles.on : ''}`}
                aria-current={activeTab === tab.id ? 'page' : undefined}
              >
                <span className={styles.navIcon}>
                  <Icon name={tab.icon} size={17} />
                </span>
                <span className={styles.navText}>
                  <b>{tab.name}</b>
                  <span>{tab.description}</span>
                </span>
                {tab.id === 'catalogs' && typed > 0 && <span className={s.navCount} title={`${typed} typed by more than one candidate`}>{typed}</span>}
              </button>
            ))}
          </nav>

          {/* Main Content */}
          <div className={styles.panel}>
            {renderTab()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminSettings;
