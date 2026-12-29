import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useClerk } from '@clerk/react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Select from 'components/ui/Select';
import { scrollPageToTop } from 'components/ui/appScroll';
import apiClient from 'lib/apiClient';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { useMyCandidateProfile } from 'hooks/useMyCandidateProfile';
import { DEFAULT_PHONE_CODE } from 'pages/candidate/candidate-profile/edit/data';
import SettingsSkeleton from 'pages/company/company-profile-settings/components/SettingsSkeleton';
import { useSettingsToast } from 'pages/company/company-profile-settings/components/SettingsToast';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import shell from 'styles/pageShell.module.scss';
import { getAccountPreferences, updateAccountPreferences, deleteAccount } from './settingsApi';
import AccountTab from './components/AccountTab';
import PrivacyTab from './components/PrivacyTab';
import DeleteAccountModal from './components/DeleteAccountModal';
import s from './styles/settings.module.scss';

// The company settings page's look (header, side menu, cards). A candidate
// account is one person, so there is no team; Account settings holds what the
// old Security tab had (devices, sign-ins, password). Help & legal left Settings for its own
// page, /candidate-help (user, 2026-12-22).
const TABS = [
  { id: 'account', name: 'Account settings', icon: 'Settings', description: 'Login, security, time zone' },
  { id: 'privacy', name: 'Privacy & visibility', icon: 'Shield', description: 'Blocking, unlock log' },
];

// Old links open where that content is now; the removed tabs open Account settings.
const TAB_ALIASES = { security: 'account', notif: 'account', appearance: 'account', data: 'privacy' };

const tabFromSearch = (search) => {
  const tab = new URLSearchParams(search).get('tab');
  const id = TAB_ALIASES[tab] || tab;
  return TABS.some((t) => t.id === id) ? id : 'account';
};

const CandidateSettings = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const clerk = useClerk();
  const { user, refetch: refetchCurrentUser } = useCurrentUser();
  const { candidate, error: candidateError, refetch: refetchCandidate } = useMyCandidateProfile();

  const [activeTab, setActiveTab] = useState(() => tabFromSearch(location.search));
  const [toast, fireToast] = useSettingsToast();
  const headRef = useRef(null);

  // The time zone saves as it changes; the phone (the CV's country code + number) waits for Save.
  const [prefs, setPrefs] = useState(null);
  const [prefsFailed, setPrefsFailed] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneCode, setPhoneCode] = useState(DEFAULT_PHONE_CODE);
  const [isSaving, setIsSaving] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadPrefs = () => {
    setPrefsFailed(false);
    getAccountPreferences().then(setPrefs).catch(() => setPrefsFailed(true));
  };
  useEffect(loadPrefs, []);

  // The phone, the hidden employers…: not shown as empty when they only didn't load.
  const loadAgain = () => {
    refetchCandidate().catch(() => {});
    if (!prefs) loadPrefs();
  };

  useEffect(() => {
    if (!candidate) return;
    setPhone(candidate.phone || '');
    setPhoneCode(candidate.phoneCode || DEFAULT_PHONE_CODE);
  }, [candidate]);

  useEffect(() => {
    if (user?.email) setLoginEmail(user.email);
  }, [user?.email]);

  // The bar's Settings link can open a tab while this page is already open (a new
  // location.key on every click, even to the same address). The old Help & legal tab
  // (?tab=help) is the Help page now.
  useEffect(() => {
    if (new URLSearchParams(location.search).get('tab') === 'help') {
      navigate('/candidate-help', { replace: true });
      return;
    }
    setActiveTab(tabFromSearch(location.search));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on navigation
  }, [location.key]);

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
  // so it needs the header's real height (it grows when the buttons wrap).
  useEffect(() => {
    const head = headRef.current;
    if (!head) return undefined;
    const sync = () => head.parentElement?.style.setProperty('--settings-head-h', `${head.offsetHeight}px`);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(head);
    return () => observer.disconnect();
  }, []);

  const savePrefs = (patch) => {
    setPrefs((p) => ({ ...p, ...patch }));
    updateAccountPreferences(patch).catch(() => fireToast('Could not save — please try again.', 'error'));
  };

  const savedPhone = candidate?.phone || '';
  const savedPhoneCode = candidate?.phoneCode || DEFAULT_PHONE_CODE;
  const phoneChanged = phone.trim() !== savedPhone || phoneCode !== savedPhoneCode;

  // Everything else is already saved; Save writes the phone when it changed.
  const handleSave = async () => {
    if (!phoneChanged) {
      fireToast('All changes are saved');
      return;
    }
    setIsSaving(true);
    try {
      await apiClient.patch('/candidates/me', { phoneCode, phone: phone.trim() });
      await refetchCandidate().catch(() => {});
      fireToast('Phone number saved');
    } catch {
      fireToast('Could not save phone number — please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoginEmailChanged = (email) => {
    setLoginEmail(email);
    refetchCurrentUser({ silent: true }).catch(() => {});
    fireToast(`Login email changed to ${email}`);
  };

  // A wrong password (or the 15-minute lock after five) is shown in the dialog, which stays open.
  const handleDeleteAccount = async ({ password, reason, comment }) => {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await deleteAccount({ password, reason, comment });
      await clerk.signOut();
      navigate('/');
    } catch (err) {
      setDeleteBusy(false);
      const { status, data } = err?.response || {};
      const known = (status === 400 || status === 429) && typeof data?.message === 'string';
      setDeleteError(known ? data.message : 'Could not delete account — please try again.');
    }
  };

  const closeDeleteModal = useCallback(() => {
    setShowDeleteModal(false);
    setDeleteError('');
  }, []);

  // The fields wait for what's saved, so none shows up empty first.
  const loading = !((candidate || candidateError) && (prefs || prefsFailed));
  const failed = !loading && !candidate;

  const renderTab = () => {
    if (loading) return <SettingsSkeleton />;
    if (failed) {
      return (
        <div className={styles.loadError} role="alert">
          <Icon name="CloudOff" size={22} />
          <div>
            <h2>Couldn’t load your settings</h2>
            <p>Nothing was changed. Check your connection and try again.</p>
          </div>
          <button type="button" className={styles.btnPrimary} onClick={loadAgain}>Try again</button>
        </div>
      );
    }
    switch (activeTab) {
      case 'account':
        return (
          <AccountTab
            email={loginEmail}
            phone={phone}
            onPhoneChange={setPhone}
            phoneCode={phoneCode}
            onPhoneCodeChange={setPhoneCode}
            prefs={prefs}
            onSavePrefs={savePrefs}
            onSave={handleSave}
            isSaving={isSaving}
            onLoginEmailChanged={handleLoginEmailChanged}
            onDeleteAccount={() => setShowDeleteModal(true)}
            fireToast={fireToast}
          />
        );
      case 'privacy':
        return <PrivacyTab fireToast={fireToast} cvEmployer={candidate?.currentEmployerName} />;
      default:
        return null;
    }
  };

  return (
    <div className={styles.page}>
      <main className={shell.narrow} style={{ paddingBottom: '70px' }}>
        {/* Page Header — stays put on desktop while the cards scroll under it */}
        <div className={styles.head} ref={headRef}>
          <div>
            <h1>Settings</h1>
            <p>Account, security and privacy — separate from your CV.</p>
          </div>

          <div className={styles.headR}>
            {/* Desktop only: on phones/tablets the header scrolls away, so Account settings has its Save at the bottom. */}
            <button className={`${styles.btnPrimary} ${styles.saveTop}`} onClick={handleSave} disabled={loading || failed || isSaving}>
              <Icon name="Save" size={16} />{isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>

        {toast}

        <div className={styles.layout}>
          {/* Phones and tablets: the sections as one dropdown showing the current one. */}
          <div className={styles.tabPicker}>
            <Select
              id="settings-section"
              aria-label="Settings section"
              listClassName={s.tabPickerMenu}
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
              </button>
            ))}
          </nav>

          {/* Main Content */}
          <div className={styles.panel}>
            <ContentSwap id={loading ? 'loading' : failed ? 'failed' : activeTab}>{renderTab()}</ContentSwap>
          </div>
        </div>
      </main>

      <DeleteAccountModal
        isVisible={showDeleteModal}
        onClose={closeDeleteModal}
        onConfirm={handleDeleteAccount}
        busy={deleteBusy}
        error={deleteError}
        onEdit={() => setDeleteError('')}
      />
    </div>
  );
};

export default CandidateSettings;
