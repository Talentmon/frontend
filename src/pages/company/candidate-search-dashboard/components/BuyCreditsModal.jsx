import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { Bone, BoneValue } from 'components/ui/Skeleton';
import CreditCoin from 'components/ui/CreditCoin';
import { usePaddleCheckout } from 'lib/usePaddleCheckout';
import { useCreditBalance } from 'lib/creditBalance';
import useDialogFocus from 'hooks/useDialogFocus';
import { formatCredits } from 'utils/formatCredits';
import { useCurrentUser } from 'lib/CurrentUserContext';
import {
  checkoutCurrencyNote,
  formatPrice,
  listPackagesWithBonuses,
  savingsPercent,
} from 'pages/company/credit-management/creditsApi';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/dashboard.module.scss';

// Packages and their bookmark bonuses, loaded once per page load for every place that opens the modal.
let packagesRequest = null;
const loadPackages = () => {
  if (!packagesRequest) {
    packagesRequest = listPackagesWithBonuses().catch((err) => {
      packagesRequest = null;
      throw err;
    });
  }
  return packagesRequest;
};

const unitWord = (n) => (n === 1 ? 'Credit' : 'Credits');
const count = (n) => formatNumber(Number(n));

// The small line icons of the "Top up credits" design (the pay button keeps our CreditCard icon).
const Line = ({ size = 14, strokeWidth = 2.2, children }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flex: 'none' }}
  >
    {children}
  </svg>
);

/**
 * Quick top-up from the header's Buy button, Search and Purchased: pick a package, see the balance it
 * leaves, then Paddle's checkout takes the payment — the button only opens it, hence "Continue to
 * payment". The balance is the shared one (lib/creditBalance), so it is the number in the top bar.
 */
/** `notice`: why it opened, shown inside the modal (e.g. not enough Credits for an unlock). */
const BuyCreditsModal = ({ onClose, onPurchased = () => {}, notice = '' }) => {
  const { balance, loaded: balanceLoaded, failed: balanceFailed } = useCreditBalance();
  // Focus moves into the modal and stays there (Escape is handled below).
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef);
  const [packages, setPackages] = useState([]);
  const [failed, setFailed] = useState(false);
  const [pickedId, setPickedId] = useState(null);
  const [result, setResult] = useState(null);
  // The balance when Continue was pressed: "After this purchase" keeps counting from it while the
  // payment goes through, instead of adding the package again to the topped-up balance.
  const startBalance = useRef(null);
  // Prices are EUR; a company paying in another currency is told how checkout charges it.
  const { company } = useCurrentUser();
  const currencyNote = checkoutCurrencyNote(company?.paymentCurrency);

  const { buy, busy, error } = usePaddleCheckout({
    onSuccess: (res) => {
      setResult(res);
      onPurchased(res);
    },
  });

  const load = () => {
    setFailed(false);
    loadPackages().then(setPackages).catch(() => setFailed(true));
  };
  useEffect(load, []);

  // The most popular package is picked until the user picks another.
  const selected = packages.find((p) => p.id === pickedId) || packages.find((p) => p.popular) || packages[0];
  const basePackage = packages.find((p) => p.credits === 1);
  const done = !!result;

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const pay = () => {
    startBalance.current = balance;
    buy(selected);
  };

  const now = (busy || done) && startBalance.current != null ? startBalance.current : balance;
  const after = now + (selected?.credits || 0);

  let cta;
  if (done) {
    cta = (
      <>
        <Icon name="Check" size={18} strokeWidth={2.6} />
        {result.credited ? `Purchased · +${formatCredits(selected?.credits)}` : 'Paid · Credits on their way'}
      </>
    );
  } else if (busy) {
    cta = 'Processing…';
  } else {
    cta = (
      <>
        <Icon name="CreditCard" size={18} />
        Continue to payment{selected && ` · ${formatPrice(selected.price, selected.currency)}`}
      </>
    );
  }

  return (
    <div ref={closing} className={styles.qbOverlay} onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <section ref={dialogRef} className={`${styles.qbModal} ${done ? styles.flashing : ''}`} role="dialog" aria-modal="true" aria-labelledby="qb-title">
        <span className={styles.qbFlash} aria-hidden="true" />

        <header className={styles.qbHead}>
          <div className={styles.qbHeadText}>
            <p className={styles.qbEyebrow}>Top up Credits</p>
            <h2 className={styles.qbTitle} id="qb-title">Choose a package</h2>
            <p className={styles.qbSub}>1 Credit unlocks one candidate.</p>
          </div>
          <span className={styles.qbHave}>
            <CreditCoin size={18} />
            You have{' '}
            <strong>
              <BoneValue dark ready={balanceLoaded || balanceFailed} w={18}>{balanceLoaded ? count(balance) : '–'}</BoneValue>
              {' '}{unitWord(balanceLoaded ? balance : 2)}
            </strong>
          </span>
          <button type="button" className={styles.qbClose} onClick={onClose} disabled={busy} aria-label="Close">
            <Line size={18}><path d="M6 6l12 12M18 6L6 18" /></Line>
          </button>
        </header>

        {notice && (
          <p className={styles.qbNotice} role="status">
            <Icon name="Info" size={16} />
            {notice}
          </p>
        )}

        {/* Only this middle part scrolls, so the title, Close and the pay button stay in view on short screens. */}
        <div className={styles.qbBody}>
        <ContentSwap
          id={failed ? 'failed' : 'packages'}
          className={styles.qbStack}
          fallback={(
            <Skeleton label="Loading packages…" className={styles.qbLoading}>
              {Array.from({ length: 5 }, (_, i) => <span key={i} className={styles.qbPack}><Bone dark w="34%" h={14} /><Bone dark w={58} h={14} /></span>)}
              <span className={styles.qbSummary} />
            </Skeleton>
          )}
        >
        {failed ? (
          <p className={styles.qbError} role="alert">
            Couldn’t load the packages.{' '}
            <button type="button" className={styles.qbRetry} onClick={load}>Try again</button>
          </p>
        ) : selected && (
          <>
          <div className={styles.qbPacks} role="radiogroup" aria-labelledby="qb-title">
            {packages.map((pkg) => {
              const on = pkg.id === selected?.id;
              const save = savingsPercent(pkg, basePackage);
              const price = formatPrice(pkg.price, pkg.currency);
              return (
                <button
                  key={pkg.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={`${pkg.name}, ${count(pkg.credits)} ${unitWord(pkg.credits)} for ${price}`}
                  className={`${styles.qbPack} ${on ? styles.sel : ''}`}
                  onClick={() => setPickedId(pkg.id)}
                  disabled={busy || done}
                >
                  <span className={styles.qbRadio} aria-hidden="true" />
                  <span className={styles.qbQty}>
                    <b>{count(pkg.credits)}</b>
                    <span>{unitWord(pkg.credits)}</span>
                  </span>
                  <span className={styles.qbPackMain}>
                    <span className={styles.qbPackName}>
                      <span>{pkg.name}</span>
                      {pkg.popular && <span className={styles.qbTag}>Most popular</span>}
                    </span>
                    <span className={styles.qbPackSub}>
                      {formatPrice(pkg.pricePerCredit, pkg.currency, { cents: true })} per Credit
                      {save > 0 && <> · <b>save {save}%</b></>}
                    </span>
                  </span>
                  <span className={styles.qbPrice}>{price}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.qbSummary}>
            <div className={styles.qbRow}>
              <span className={styles.qbRowLabel}>After this purchase</span>
              <span className={styles.qbRowValue} role="status">
                {balanceLoaded ? count(now) : '–'}
                <span className={styles.qbArrow}>
                  <Line><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></Line>
                </span>
                <CreditCoin size={18} />
                <strong>{balanceLoaded ? count(after) : `+${count(selected.credits)}`}</strong> {unitWord(balanceLoaded ? after : selected.credits)}
              </span>
            </div>
            {selected.bookmarkBonus > 0 && (
              <div className={styles.qbRow}>
                <span className={styles.qbRowLabel}>Bonus</span>
                <span className={styles.qbBonus}>
                  <Line><path d="M6 4h12v17l-6-4-6 4z" /></Line>
                  <strong>+{count(selected.bookmarkBonus)} bookmarks</strong>
                  {selected.bookmarkBonusMonths > 0 && <span>for {selected.bookmarkBonusMonths} months</span>}
                </span>
              </div>
            )}
          </div>
          </>
        )}
        </ContentSwap>
        </div>

        <div className={styles.qbFooter}>
          {error && <p className={styles.qbError}>{error}</p>}
          <button
            type="button"
            className={`${styles.qbCta} ${done ? styles.done : ''}`}
            onClick={() => (done ? onClose() : pay())}
            disabled={busy || !selected}
          >
            {cta}
          </button>
          <div className={styles.qbTrust}>
            <span>
              <Line strokeWidth={2}>
                <path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z" />
                <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
              </Line>
              Secure checkout by Paddle
            </span>
            <span>
              <Line strokeWidth={2}>
                <path d="M12 12c-1.8-2.4-3.4-3.6-5-3.6a3.6 3.6 0 0 0 0 7.2c1.6 0 3.2-1.2 5-3.6zm0 0c1.8 2.4 3.4 3.6 5 3.6a3.6 3.6 0 0 0 0-7.2c-1.6 0-3.2 1.2-5 3.6z" />
              </Line>
              Credits never expire
            </span>
          </div>
          {currencyNote && <p className={styles.qbFinal}>{currencyNote}</p>}
          <p className={styles.qbFinal}>
            All purchases are final and non-refundable. <a href="/refund-policy" target="_blank" rel="noreferrer">Refund Policy</a>
          </p>
        </div>
      </section>
    </div>
  );
};

export default BuyCreditsModal;
