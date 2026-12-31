import { useEffect, useState, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import CreditBalance from './components/CreditBalance';
import CreditPackages from './components/CreditPackages';
import TransactionHistory from './components/TransactionHistory';
import UsageAnalytics from './components/UsageAnalytics';
import LowBalanceAlertSettings from './components/LowBalanceAlertSettings';
import PaymentMethods from './components/PaymentMethods';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import Toast from 'components/ui/Toast';
import ContentSwap from 'components/ui/ContentSwap';
import { BoneValue } from 'components/ui/Skeleton';
import CreditCoin from 'components/ui/CreditCoin';
import Select from 'components/ui/Select';
import { usePaddleCheckout } from 'lib/usePaddleCheckout';
import { refreshCreditBalance, useCreditBalance } from 'lib/creditBalance';
import useDialogFocus from 'hooks/useDialogFocus';
import useSlidingThumb from 'hooks/useSlidingThumb';
import { scrollPageToTop } from 'components/ui/appScroll';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { creditWord, formatCredits } from 'utils/formatCredits';
import { checkoutCurrencyNote, formatPrice, getUsageAnalytics } from './creditsApi';
import { formatNumber } from 'utils/numbers';
import styles from './styles/credits.module.scss';
import shell from 'styles/pageShell.module.scss';

// Overview panel header icons (bar chart on a baseline, sparkles) — not in lucide in this shape.
const StatsIcon = () => (
  <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 21h18" /><path d="M6 17v-4" /><path d="M10 17V9" /><path d="M14 17V5" /><path d="M18 17v-6" />
  </svg>
);

const SparkleIcon = () => (
  <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 1.5Q15 9 22.5 10Q15 11 14 18.5Q13 11 5.5 10Q13 9 14 1.5Z" />
    <path d="M5 16.5Q5.3 18.7 7.5 19Q5.3 19.3 5 21.5Q4.7 19.3 2.5 19Q4.7 18.7 5 16.5Z" fill="currentColor" strokeWidth="1" />
  </svg>
);

const CreditManagement = () => {
  // Shared with the top bar, so a purchase from either one shows on both.
  // hasCreditHistory is null until the balance loads, false for a company that has never had Credits.
  const { balance: currentBalance, lowBalanceThreshold: lowThreshold, hasCreditHistory, loaded: balanceLoaded, failed: balanceFailed } = useCreditBalance();
  // Until Search opens (prelaunch) the page only shows what Credits will cost: the other tabs are locked.
  const { company, searchOpen } = useCurrentUser();
  // Prices are EUR; a company paying in another currency is told how checkout charges it.
  const currencyNote = checkoutCurrencyNote(company?.paymentCurrency);
  const [quickStats, setQuickStats] = useState(null);
  const [quickStatsFailed, setQuickStatsFailed] = useState(false);
  const statsReady = !!quickStats || quickStatsFailed;
  // ?tab=analytics — a link that opens straight on one tab (Purchased's "View analytics", the bell's refund and
  // correction notices), also when it is clicked while the page is already open.
  const [searchParams] = useSearchParams();
  const { key: visit } = useLocation();
  const askedTab = ['overview', 'purchase', 'history', 'analytics', 'settings', 'payment'].find((id) => id === searchParams.get('tab'));
  const [pickedTab, setActiveTab] = useState(askedTab ?? 'overview');
  const activeTab = searchOpen ? pickedTab : 'purchase';
  useEffect(() => {
    if (askedTab) setActiveTab(askedTab);
  }, [visit, askedTab]);
  const tabsRef = useSlidingThumb(activeTab);
  // Another tab starts at its top, not where the last one was left (as on Company profile settings).
  const firstTab = useRef(true);
  useEffect(() => {
    if (firstTab.current) {
      firstTab.current = false;
      return;
    }
    scrollPageToTop();
  }, [activeTab]);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  // Focus moves into the purchase confirmation and stays there (Escape is handled below).
  const purchaseDialogRef = useRef(null);
  useDialogFocus(purchaseDialogRef, { active: showPurchaseModal });
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [purchaseResult, setPurchaseResult] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);

  const isLowBalance = balanceLoaded && currentBalance <= lowThreshold;

  const showToast = (message) => {
    setToastMsg(message);
    clearTimeout(toastTimer?.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600);
  };

  const { buy, busy, error: checkoutError } = usePaddleCheckout({
    onSuccess: ({ credited }) => {
      setPurchaseResult({ credited });
      showToast(credited ? 'Credits added to your balance!' : 'Payment confirmed — credits are on their way.');
    },
  });

  useEffect(() => {
    if (!searchOpen) return;
    getUsageAnalytics(6)
      .then(({ thisMonth, allTime, pace }) => {
        setQuickStats({
          usedThisMonth: thisMonth.unlocked,
          profilesUnlocked: allTime.unlocked,
          avgUsed: Math.round(pace.perMonth),
          pacePerMonth: pace.perMonth,
          hiresThisMonth: thisMonth.hires,
        });
      })
      .catch(() => setQuickStatsFailed(true));
  }, [searchOpen]);

  const tabs = [
    { id: 'overview', name: 'Overview', icon: 'BarChart3' },
    { id: 'purchase', name: 'Purchase', icon: 'ShoppingCart' },
    { id: 'history', name: 'History', icon: 'Clock' },
    { id: 'analytics', name: 'Analytics', icon: 'TrendingUp' },
    { id: 'settings', name: 'Settings', icon: 'Settings' },
    { id: 'payment', name: 'Payment', icon: 'CreditCard' }
  ].map((tab) => (searchOpen || tab.id === 'purchase' ? tab : { ...tab, icon: 'Lock', locked: true }));

  const handlePurchase = (packageData) => {
    setSelectedPackage(packageData);
    setPurchaseResult(null);
    setShowPurchaseModal(true);
  };

  // Stays open while a payment is in flight, so its result can't land on a different package's modal.
  const handleCloseModal = () => {
    if (busy) return;
    setShowPurchaseModal(false);
    setSelectedPackage(null);
    setPurchaseResult(null);
  };

  useEffect(() => {
    if (!showPurchaseModal) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') handleCloseModal(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- handleCloseModal only reads busy, which is listed
  }, [showPurchaseModal, busy]);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div>
            <CreditBalance
              balance={currentBalance}
              loaded={balanceLoaded}
              failed={balanceFailed}
              onRetry={refreshCreditBalance}
              isLowBalance={hasCreditHistory !== null && isLowBalance}
              isNewCompany={hasCreditHistory === false}
              onBuy={() => setActiveTab('purchase')}
            />

            <div className={styles.ovGrid}>
              <section className={styles.ovPanel} aria-labelledby="quick-stats-title">
                <div className={styles.ovPanelHead}>
                  <StatsIcon />
                  <h2 className={styles.ovPanelTitle} id="quick-stats-title">Quick stats</h2>
                </div>

                <dl className={styles.ovStats}>
                  <div className={styles.ovStat}>
                    <dt className={styles.ovStatLabel}>
                      <span className={`${styles.chip} ${styles.chipAmber}`} aria-hidden="true"><span className={styles.chipCoin}></span></span>
                      <span>Used this month</span>
                    </dt>
                    <BoneValue as="dd" ready={statsReady} className={styles.ovStatValue}>
                      <span>{quickStats ? quickStats.usedThisMonth : '—'}</span>
                      {quickStats && <span className={styles.ovStatUnit}>{creditWord(quickStats.usedThisMonth)}</span>}
                    </BoneValue>
                  </div>

                  <div className={styles.ovStat}>
                    <dt className={styles.ovStatLabel}>
                      <span className={`${styles.chip} ${styles.chipBlue}`} aria-hidden="true"><Icon name="UserRound" size={18} /></span>
                      <span>Profiles unlocked</span>
                    </dt>
                    <BoneValue as="dd" ready={statsReady} className={styles.ovStatValue}>
                      <span>{quickStats ? quickStats.profilesUnlocked : '—'}</span>
                      {quickStats && <span className={styles.ovStatUnit}>in total</span>}
                    </BoneValue>
                  </div>

                  <div className={styles.ovStat}>
                    <dt className={styles.ovStatLabel}>
                      <span className={`${styles.chip} ${styles.chipIndigo}`} aria-hidden="true"><Icon name="Wallet" size={18} /></span>
                      <span>Average monthly spend</span>
                    </dt>
                    <BoneValue as="dd" ready={statsReady} className={styles.ovStatValue}>
                      <span>{quickStats ? quickStats.avgUsed : '—'}</span>
                      {quickStats && <span className={styles.ovStatUnit}>{creditWord(quickStats.avgUsed)}</span>}
                    </BoneValue>
                  </div>

                  <div className={styles.ovStat}>
                    <dt className={styles.ovStatLabel}>
                      <span className={`${styles.chip} ${styles.chipGreen}`} aria-hidden="true"><Icon name="TrendingUp" size={18} /></span>
                      <span>Hires this month</span>
                    </dt>
                    <BoneValue as="dd" ready={statsReady} className={`${styles.ovStatValue} ${styles.positive}`}>
                      <span>{quickStats ? quickStats.hiresThisMonth : '—'}</span>
                    </BoneValue>
                  </div>
                </dl>
              </section>

              <section className={styles.ovPanel} aria-labelledby="recommendations-title">
                <div className={styles.ovPanelHead}>
                  <SparkleIcon />
                  <h2 className={styles.ovPanelTitle} id="recommendations-title">Recommendations</h2>
                </div>

                <ul className={styles.ovRecs}>
                  <li>
                    <button type="button" className={styles.ovRec} onClick={() => setActiveTab('analytics')}>
                      <span className={`${styles.chip} ${styles.chipLg} ${styles.chipGreen}`} aria-hidden="true"><Icon name="TrendingUp" size={20} /></span>
                      <span className={styles.ovRecText}>
                        <span className={styles.ovRecTitle}>Track your usage</span>
                        <span className={styles.ovRecDesc}>See trends and hires in the Analytics tab</span>
                      </span>
                      <Icon name="ChevronRight" size={18} className={styles.ovRecArrow} aria-hidden="true" />
                    </button>
                  </li>
                  <li>
                    <button type="button" className={styles.ovRec} onClick={() => setActiveTab('settings')}>
                      <span className={`${styles.chip} ${styles.chipLg} ${styles.chipAmber}`} aria-hidden="true"><Icon name="BellRing" size={20} /></span>
                      <span className={styles.ovRecText}>
                        <span className={styles.ovRecTitle}>Low balance alert</span>
                        <span className={styles.ovRecDesc}>Get a heads-up before you run out</span>
                      </span>
                      <Icon name="ChevronRight" size={18} className={styles.ovRecArrow} aria-hidden="true" />
                    </button>
                  </li>
                  <li>
                    <button type="button" className={styles.ovRec} onClick={() => setActiveTab('purchase')}>
                      <span className={`${styles.chip} ${styles.chipLg} ${styles.chipBlue}`} aria-hidden="true"><Icon name="Award" size={20} /></span>
                      <span className={styles.ovRecText}>
                        <span className={styles.ovRecTitle}>Bigger packages, lower cost per unlock</span>
                        <span className={styles.ovRecDesc}>Compare packages on the Purchase tab</span>
                      </span>
                      <Icon name="ChevronRight" size={18} className={styles.ovRecArrow} aria-hidden="true" />
                    </button>
                  </li>
                </ul>
              </section>
            </div>
          </div>
        );
      case 'purchase':
        return <CreditPackages onPurchase={handlePurchase} viewOnly={!searchOpen} />;
      case 'history':
        return <TransactionHistory balance={currentBalance} balanceLoaded={balanceLoaded} balanceFailed={balanceFailed} />;
      case 'analytics':
        return <UsageAnalytics />;
      case 'settings':
        return (
          <LowBalanceAlertSettings
            balance={currentBalance}
            balanceLoaded={hasCreditHistory !== null}
            balanceFailed={balanceFailed}
            pacePerMonth={quickStats?.pacePerMonth}
            onBuy={() => setActiveTab('purchase')}
          />
        );
      case 'payment':
        return <PaymentMethods onNotify={showToast} onBuy={() => setActiveTab('purchase')} />;
      default:
        return null;
    }
  };

  return (
    <div className={styles.page}>
      <main className={shell.narrow} style={{ paddingBottom: '32px' }}>
        {/* Page Header */}
        <div className={styles.head}>
          <div>
            <h1>Credits management</h1>
            <p>{searchOpen ? 'Buy, track, and manage your Credits for unlocking profiles' : 'What it will cost to unlock profiles once Search opens'}</p>
          </div>

          {searchOpen && (
            <div className={styles.headR}>
              <div className={`${styles.balChip} ${isLowBalance ? styles.low : ''}`}>
                <CreditCoin size={20} tone="light" />
                <BoneValue ready={balanceLoaded || balanceFailed} w={28}>
                  {balanceLoaded ? formatNumber(currentBalance ?? 0) : '–'}
                </BoneValue>
                <span className={styles.balChipUnit}>{creditWord(balanceLoaded ? currentBalance : 2)}</span>
              </div>

              {/* It only leads to the Purchase tab, so it folds away while that tab is open. */}
              <div className={`${styles.headBuy} ${activeTab === 'purchase' ? styles.headBuyAway : ''}`} inert={activeTab === 'purchase'}>
                <div>
                  <button className={styles.btnPrimary} onClick={() => setActiveTab('purchase')}>
                    <Icon name="Plus" size={16} />Buy Credits
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Phones: the tabs as one dropdown showing the current one (as on Settings). */}
        <div className={styles.tabPicker}>
          <Select
            id="credits-section"
            aria-label="Credits section"
            options={tabs.map((tab) => ({ value: tab.id, label: tab.name, icon: tab.icon, disabled: tab.locked }))}
            value={activeTab}
            onChange={setActiveTab}
            renderLabel={(option) => (
              <span className={styles.tabPickerOption}>
                <Icon name={option?.icon} size={18} />
                {option?.label}
              </span>
            )}
          />
        </div>

        {/* Navigation Tabs */}
        <nav className={styles.tabs} ref={tabsRef}>
          {tabs?.map((tab) => (
            <button
              key={tab?.id}
              onClick={() => setActiveTab(tab?.id)}
              className={`${styles.tab} ${activeTab === tab?.id ? styles.on : ''}`}
              disabled={tab.locked}
              title={tab.locked ? 'Opens together with Search' : undefined}
              aria-current={activeTab === tab?.id ? 'page' : undefined}
            >
              <Icon name={tab?.icon} size={18} />
              <span>{tab?.name}</span>
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        <div className={styles.panel}>
          <ContentSwap id={activeTab}>{renderTabContent()}</ContentSwap>
        </div>
      </main>
      {/* Purchase Confirmation Modal */}
      {showPurchaseModal && selectedPackage && (
        <div ref={closing} className={styles.modalOverlay} onClick={handleCloseModal}>
          <div
            ref={purchaseDialogRef}
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="purchase-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button className={styles.modalClose} onClick={handleCloseModal} disabled={busy} aria-label="Close">
              <Icon name="X" size={18} />
            </button>

            <div className={styles.modalIcon}>
              <Icon name="ShoppingCart" size={30} />
            </div>

            {purchaseResult ? (
              <>
                <p className={styles.modalEyebrow}>Purchase confirmation</p>
                <h2 className={styles.modalTitle} id="purchase-modal-title">Payment successful</h2>
                <p className={styles.modalSub}>
                  {purchaseResult.credited
                    ? <>Your <b>+{formatCredits(selectedPackage?.credits)}</b> {selectedPackage?.credits === 1 ? 'is' : 'are'} now available.</>
                    : 'Your card was charged — credits will appear on your balance shortly.'}
                </p>
                <div className={styles.modalActions}>
                  <button className={`${styles.btnFull} ${styles.done}`} onClick={handleCloseModal}>
                    <Icon name="Check" size={16} />Done
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className={styles.modalEyebrow}>Purchase confirmation</p>
                {/* "Buy 30 Credits": the package name ("Buy 1", "Growth"…) is in the badge below; "Buy 1 package" read oddly. */}
                <h2 className={styles.modalTitle} id="purchase-modal-title">Buy {selectedPackage?.credits} {creditWord(selectedPackage?.credits)}</h2>
                <p className={styles.modalSub}>
                  Credits are added right after payment and <b>never expire</b>. You only spend them when you unlock a candidate.
                </p>

                <div className={styles.modalBox}>
                  <div className={styles.modalRow}>
                    <span className={styles.modalRowKey}>Package</span>
                    <span className={styles.modalPkgBadge}>
                      <Icon name="CheckCheck" size={13} />
                      {selectedPackage?.name}
                    </span>
                  </div>
                  <div className={styles.modalRow}>
                    <span className={styles.modalRowKey}>Credits</span>
                    <b>
                      +{selectedPackage?.credits}{' '}
                      <span style={{ color: '#8693A0', fontWeight: 400 }}>
                        ({formatPrice(selectedPackage?.pricePerCredit, selectedPackage?.currency, { cents: true })} / unlock)
                      </span>
                    </b>
                  </div>
                  {selectedPackage?.bookmarkBonus > 0 && (
                    <div className={styles.modalRow}>
                      <span className={styles.modalRowKey}>Bonus</span>
                      <b>+{selectedPackage.bookmarkBonus} bookmarks · {selectedPackage.bookmarkBonusMonths}{' '}months</b>
                    </div>
                  )}
                  <div className={styles.modalRow}>
                    <span className={styles.modalRowKey}>Price</span>
                    <b>{formatPrice(selectedPackage?.price, selectedPackage?.currency)}</b>
                  </div>
                </div>

                {currencyNote && <p className={styles.modalFine}>{currencyNote}</p>}
                <p className={styles.modalFine}>
                  All purchases are final and non-refundable.{' '}
                  <a href="/refund-policy" target="_blank" rel="noopener noreferrer">Refund Policy</a>
                </p>

                {checkoutError && <p className={styles.checkoutError}>{checkoutError}</p>}

                <div className={styles.modalActions}>
                  <button className={styles.btnOutline} onClick={handleCloseModal} disabled={busy}>
                    Cancel
                  </button>
                  <button className={styles.btnFull} onClick={() => buy(selectedPackage)} disabled={busy}>
                    {/* Payment itself happens in Paddle's checkout, which this opens. */}
                    {busy ? (
                      'Processing…'
                    ) : (
                      <>
                        Continue to payment
                        <Icon name="ArrowRight" size={16} />
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Toast message={toastMsg} />
    </div>
  );
};

export default CreditManagement;
