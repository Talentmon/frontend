import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useClerk } from '@clerk/react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import { scrollPageToTop } from 'components/ui/appScroll';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import Select from 'components/ui/Select';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { clearSalaryView } from 'lib/salaryView';
import CompanyInformationTab from './components/CompanyInformationTab';
import TeamManagementTab from './components/TeamManagementTab';
import ReputationManagementTab from './components/ReputationManagementTab';
import AccountPreferencesTab from './components/AccountPreferencesTab';
import FilterSettingsTab from './components/FilterSettingsTab';
import PublicProfilePreview from './components/PublicProfilePreview';
import SettingsSkeleton from './components/SettingsSkeleton';
import DeleteAccountModal from './components/DeleteAccountModal';
import { useSettingsToast } from './components/SettingsToast';
import {
  getCompany,
  updateCompany,
  companyToFrontend,
  companyToPayload,
  getMyReviews,
  reviewsToReputationData,
  getCompanyPreferences,
  updateMyPreferences,
  companyPreferencesToFrontend,
  personalPreferencesToPayload,
  deleteCompanyAccount,
  validateCompany,
  REQUIRED_COMPANY_FIELD_LABELS,
  FILTER_SETTINGS_FIELDS,
} from './companyApi';
import { loadCatalog } from 'utils/catalog';
import { numberFormat } from 'utils/numbers';

// The tab a profile field is on (Salary view and Match are on Filter settings).
const tabOfField = (field) => (FILTER_SETTINGS_FIELDS.includes(field) ? 'filters' : 'company');
import styles from './styles/company.module.scss';
import shell from 'styles/pageShell.module.scss';

const CompanyProfileSettings = () => {
  const navigate = useNavigate();
  const clerk = useClerk();
  const { refetch: refetchCurrentUser, saveNumberFormat, isCompanyOwner, company: currentCompany, searchOpen } = useCurrentUser();
  const [confirmDialog, askConfirm] = useConfirmDialog();
  // A bell link can open a tab directly (?tab=reputation for review notifications).
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState('company');
  // Another tab starts at its top, not at the scroll position the last one was left at.
  const firstTab = useRef(true);
  useEffect(() => {
    if (firstTab.current) {
      firstTab.current = false;
      return;
    }
    scrollPageToTop();
  }, [activeTab]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  // The profile couldn't be loaded: a message with Try again, never an empty form that Save would write.
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [toast, fireToast] = useSettingsToast();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const headRef = useRef(null);

  const [companyData, setCompanyData] = useState(null);
  const [reputationData, setReputationData] = useState(null);
  const [preferences, setPreferences] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    // The industry list too: the profile can't be filled in without it.
    Promise.all([getCompany(), getMyReviews(), getCompanyPreferences(), loadCatalog()])
      .then(([company, reviews, prefs]) => {
        if (cancelled) return;
        setCompanyData(companyToFrontend(company));
        setReputationData(reviewsToReputationData(reviews));
        setPreferences(companyPreferencesToFrontend(prefs));
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!tabParam) return;
    if (['company', 'team', 'reputation', 'preferences', 'filters'].includes(tabParam)) setActiveTab(tabParam);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('tab');
      return next;
    }, { replace: true });
  }, [tabParam, setSearchParams]);

  const tabs = [
    {
      id: 'company',
      name: 'Company information',
      icon: 'Building2',
      description: 'Profile and payments'
    },
    {
      id: 'team',
      name: 'Team',
      icon: 'Users',
      description: 'Members and invites'
    },
    {
      id: 'reputation',
      name: 'Reputation',
      icon: 'Star',
      description: 'Ratings and reviews'
    },
    {
      id: 'preferences',
      name: 'Account settings',
      icon: 'Settings',
      description: 'Login, security, time zone'
    },
    {
      id: 'filters',
      name: 'Filter settings',
      icon: 'SlidersHorizontal',
      description: 'Salary view and match'
    }
  ];

  const handleSaveCompany = async () => {
    const errors = validateCompany(companyData);
    setFieldErrors(errors);
    const errorFields = Object.keys(errors);
    if (errorFields.length > 0) {
      // Each bad field says what's wrong with it: go to the first one, on its tab.
      setActiveTab(errorFields.some((field) => tabOfField(field) === 'company') ? 'company' : 'filters');
      setTimeout(() => {
        document.querySelector('[data-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 0);
      return;
    }

    // The first pick is free; every later change locks size for a year (backend: sizeChangeableFrom).
    if (companyData.savedSize && companyData.size !== companyData.savedSize) {
      const nextChange = new Date();
      nextChange.setFullYear(nextChange.getFullYear() + 1);
      const confirmed = await askConfirm({
        title: 'Save the new company size?',
        message: `Company size can only be changed once a year. After this change, the next one is possible on ${nextChange.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`,
        confirmLabel: 'Save new size',
        icon: 'Users',
      });
      if (!confirmed) return;
    }

    const wasComplete = companyData.profileComplete;
    setIsSaving(true);
    try {
      const saved = await updateCompany(companyToPayload(companyData));
      setCompanyData((prev) => ({ ...prev, ...companyToFrontend(saved) }));
      // A new default salary view applies right away, over any switch made in the Salary filter.
      if (
        saved.salaryViewBasis !== currentCompany?.salaryViewBasis ||
        saved.salaryViewPeriod !== currentCompany?.salaryViewPeriod ||
        saved.salaryViewCurrency !== currentCompany?.salaryViewCurrency
      ) {
        clearSalaryView();
      }
      // Silent: refreshes the header's company name and the nav/route gate
      // without RequireAuth unmounting this page mid-save.
      await refetchCurrentUser({ silent: true }).catch(() => {});
      if (!wasComplete && saved.profileComplete) {
        fireToast("Your profile is complete — taking you to candidate search…");
        setTimeout(() => navigate('/candidate-search-dashboard'), 1500);
        return;
      }
      fireToast(activeTab === 'filters' ? 'Filter settings saved' : 'Company information saved');
    } catch (err) {
      fireToast(err?.response?.data?.message || 'Could not save — please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!isCompanyOwner && !preferences?.name?.trim()) {
      fireToast('Your name is required — your teammates see it next to what you unlock, save and buy.', 'error');
      return;
    }
    setIsSavingPrefs(true);
    try {
      // Everything saved on this tab is the signed-in member's own.
      const saved = await updateMyPreferences(personalPreferencesToPayload(preferences));
      // The number format belongs to the login, not to the seat on the team.
      if (preferences.numberFormat !== numberFormat()) await saveNumberFormat(preferences.numberFormat);
      setPreferences(companyPreferencesToFrontend(saved));
      // Silent: picks up a changed display name without unmounting this page.
      refetchCurrentUser({ silent: true }).catch(() => {});
      fireToast('Account settings saved');
    } catch (err) {
      fireToast(err?.response?.data?.message || 'Could not save — please try again.', 'error');
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleCompanyDataChange = (newData, changedField) => {
    setCompanyData(newData);
    if (changedField && fieldErrors[changedField]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[changedField];
        return next;
      });
    }
  };

  const handlePreferencesChange = (newPreferences) => {
    setPreferences(newPreferences);
  };

  // The backend already moved it everywhere (team list, and the company email for the owner) — mirror that here.
  const handleLoginEmailChanged = (email) => {
    setPreferences((prev) => ({ ...prev, email }));
    if (isCompanyOwner) setCompanyData((prev) => (prev ? { ...prev, email } : prev));
    refetchCurrentUser({ silent: true }).catch(() => {});
    fireToast(`Login email changed to ${email}`);
  };

  // Company.email follows the owner's login, and the page now renders for a recruiter.
  const handleOwnershipTransferred = () => {
    getCompany()
      .then((company) => setCompanyData((prev) => ({ ...prev, ...companyToFrontend(company) })))
      .catch(() => {});
    refetchCurrentUser({ silent: true }).catch(() => {});
  };

  // A wrong password (or the 15-minute lock after five) is shown in the modal, which stays open.
  const handleDeleteAccount = async ({ password, reason, comment }) => {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await deleteCompanyAccount({ password, reason, comment });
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

  const canSave = isCompanyOwner || activeTab === 'preferences';

  const renderTabContent = () => {
    switch (activeTab) {
      case 'company':
        return (
          <CompanyInformationTab
            companyData={companyData}
            onDataChange={handleCompanyDataChange}
            onSave={handleSaveCompany}
            isSaving={isSaving}
            fireToast={fireToast}
            errors={fieldErrors}
            readOnly={!isCompanyOwner}
            onOpenAccount={() => setActiveTab('preferences')}
          />
        );
      case 'team':
        return (
          <TeamManagementTab
            fireToast={fireToast}
            onOwnershipTransferred={handleOwnershipTransferred}
            onOpenAccount={() => setActiveTab('preferences')}
          />
        );
      case 'reputation':
        return (
          <ReputationManagementTab
            reputationData={reputationData}
            companyName={companyData?.name}
            onChange={(data) => setReputationData(reviewsToReputationData(data))}
          />
        );
      case 'filters':
        return (
          <FilterSettingsTab
            companyData={companyData}
            onDataChange={handleCompanyDataChange}
            onSave={handleSaveCompany}
            isSaving={isSaving}
            errors={fieldErrors}
            readOnly={!isCompanyOwner}
          />
        );
      case 'preferences':
        return (
          <AccountPreferencesTab
            preferences={preferences}
            onPreferencesChange={handlePreferencesChange}
            onSave={handleSavePreferences}
            isSaving={isSavingPrefs}
            onDeleteAccount={() => setShowDeleteModal(true)}
            onLoginEmailChanged={handleLoginEmailChanged}
            fireToast={fireToast}
            isOwner={isCompanyOwner}
          />
        );
      default:
        return null;
    }
  };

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
  }, [loading]);

  if (loadError) {
    return (
      <div className={styles.page}>
        <main className={shell.narrow} style={{ paddingBottom: '70px' }}>
          <div className={styles.loadError} role="alert">
            <Icon name="CloudOff" size={22} />
            <div>
              <h2>Couldn’t load your company profile</h2>
              <p>Nothing was changed. Check your connection and try again.</p>
            </div>
            <button type="button" className={styles.btnPrimary} onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </button>
          </div>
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
            <h1>Company profile settings</h1>
            <p>Manage your company information, reputation, and account settings</p>
          </div>

          <div className={styles.headR}>
            <button className={styles.btnGhost} onClick={() => setShowPreview(true)} disabled={loading}>
              <Icon name="Eye" size={16} />Preview profile
            </button>
            {/* Recruiters can only save their own settings — the company profile is owner-only.
                Desktop only: on phones/tablets the header scrolls away, so each tab has its Save at the bottom. */}
            <button
              className={`${styles.btnPrimary} ${styles.saveTop} ${canSave ? '' : styles.saveAway}`}
              onClick={activeTab === 'preferences' ? handleSavePreferences : handleSaveCompany}
              disabled={loading || isSaving || isSavingPrefs}
              inert={!canSave}
            >
              <Icon name="Save" size={16} />{(isSaving || isSavingPrefs) ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>

        {/* Onboarding gate — driven by the last *saved* state from the backend, not the live form */}
        {companyData && !companyData.profileComplete && (
          <div className={styles.onboard}>
            <span className={styles.onboardIcon}>
              <Icon name="Lock" size={18} />
            </span>
            <div>
              <div className={styles.onboardTitle}>Complete your company profile</div>
              <p className={styles.onboardText}>
                Fill in the required fields marked with <span className={styles.req}>*</span> and save.
                {searchOpen
                  ? 'Search, Bookmarked, Purchased and Credits unlock as soon as your profile is complete.'
                  : 'Your company then gets 1 free Credit when Search opens, and you can already see how Search will look.'}
              </p>
              <button type="button" className={styles.onboardGuide} onClick={() => navigate('/help')}>
                Not sure where to start? Read the guide
                <Icon name="ArrowRight" size={14} />
              </button>
              {companyData.missingFields.length > 0 && (
                <div className={styles.onboardMissing}>
                  <span>Still missing:</span>
                  {/* Each one opens the tab it's on (Salary view is on Filter settings). */}
                  {companyData.missingFields.map((field) => (
                    <button
                      type="button"
                      key={field}
                      className={styles.onboardChip}
                      onClick={() => setActiveTab(tabOfField(field))}
                    >
                      {REQUIRED_COMPANY_FIELD_LABELS[field] || field}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {toast}

        <div className={styles.layout}>
          {/* Phones and tablets: the sections as one dropdown showing the current one. */}
          <div className={styles.tabPicker}>
            <Select
              id="settings-section"
              aria-label="Settings section"
              listClassName={styles.tabPickerMenu}
              options={tabs.map((tab) => ({ value: tab.id, label: tab.name, icon: tab.icon, sub: tab.description }))}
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
          <nav className={styles.sidenav}>
            {tabs?.map((tab) => (
              <button
                key={tab?.id}
                onClick={() => setActiveTab(tab?.id)}
                className={`${styles.snav} ${activeTab === tab?.id ? styles.on : ''}`}
              >
                <span className={styles.navIcon}>
                  <Icon name={tab?.icon} size={17} />
                </span>
                <span className={styles.navText}>
                  <b>{tab?.name}</b>
                  <span>{tab?.description}</span>
                </span>
              </button>
            ))}
          </nav>

          {/* Main Content */}
          <div className={styles.panel}>
            <ContentSwap id={loading ? 'loading' : activeTab}>
              {loading ? <SettingsSkeleton label="Loading your company profile…" /> : renderTabContent()}
            </ContentSwap>
          </div>
        </div>
      </main>
      {/* Public Profile Preview Modal */}
      <PublicProfilePreview
        companyData={companyData}
        reputationData={reputationData}
        isVisible={showPreview}
        onClose={() => setShowPreview(false)}
        // Candidates go to the company's reviews page; the company to its own Reputation tab.
        onSeeAllReviews={() => {
          setShowPreview(false);
          // Another tab scrolls to the top by itself (the effect on activeTab).
          if (activeTab === 'reputation') scrollPageToTop();
          else setActiveTab('reputation');
        }}
      />

      {/* Delete Account Confirmation Modal */}
      <DeleteAccountModal
        isVisible={showDeleteModal}
        companyName={companyData?.name}
        onClose={closeDeleteModal}
        onConfirm={handleDeleteAccount}
        busy={deleteBusy}
        error={deleteError}
        onEdit={() => setDeleteError('')}
      />
      {confirmDialog}
    </div>
  );
};

export default CompanyProfileSettings;
