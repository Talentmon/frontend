import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { Bone, BoneLines } from 'components/ui/Skeleton';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { creditWord, formatCredits } from 'utils/formatCredits';
import { formatNumber } from 'utils/numbers';
import { checkoutCurrencyNote, formatPrice, listPackagesWithBonuses, savingsPercent } from '../creditsApi';
import styles from '../styles/credits.module.scss';

// The strip under the packages. Prices are VAT-inclusive in Paddle (tax_mode internal) and no card data is stored here.
const payNotes = [
  { icon: 'ShieldCheck', chip: 'chipGreen', title: 'Prices include VAT', text: 'The price you see is the price you pay.' },
  { icon: 'Lock', chip: 'chipBlue', title: 'Secure card payment', text: 'Processed by Paddle.' },
  { icon: 'Infinity', chip: 'chipAmber', title: 'Credits never expire', text: 'Use them whenever you need them.' },
];

// What costs nothing, as pills in the green "Always free" box.
const FREE_THINGS = ['Search', 'Filters', 'CV previews', 'Bookmarks', 'Notes'];

// The gold coin beside Credit amounts.
const Coin = ({ big = false }) => <span className={`${styles.pkgCoin} ${big ? styles.pkgCoinBig : ''}`} aria-hidden="true" />;

// What a Credit pays for on the left, what costs nothing on the right.
const PackagesHead = ({ viewOnly }) => (
  <div className={styles.pkgsHead}>
    <div className={styles.pkgsTitle}>
      <h2>{viewOnly ? 'Credits packages' : 'Choose a Credits package'}</h2>
      <p><Coin /><span><b>1 Credit unlocks one candidate</b>: full profile with contact details.</span></p>
    </div>
    <div className={styles.pkgsFree}>
      <p className={styles.pkgsFreeLabel}><Icon name="Gift" size={17} />Always free</p>
      <ul>
        {FREE_THINGS.map((thing) => (
          <li key={thing}><Icon name="Check" size={12} strokeWidth={2.8} />{thing}</li>
        ))}
      </ul>
    </div>
  </div>
);

// The cards while they load.
const PackagesLoading = () => (
  <div className={styles.pkgsWrap}>
    <Skeleton label="Loading packages…" className={styles.pkgs}>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className={`${styles.pkg} ${styles.pkgLoading}`}>
          <Bone w="52%" h={14} />
          <Bone w="70%" h={34} r={9} />
          <BoneLines widths={['44%', '84%']} />
          <Bone h={56} r={12} />
          <Bone h={44} r={11} />
        </div>
      ))}
    </Skeleton>
  </div>
);

/** `viewOnly`: Search isn't open yet (prelaunch), so the packages can be looked at, not bought. */
const CreditPackages = ({ onPurchase, viewOnly = false }) => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Paying in another currency than the EUR prices: one note under the packages says how it's charged.
  const { company } = useCurrentUser();
  const currencyNote = checkoutCurrencyNote(company?.paymentCurrency);

  const load = () => {
    setLoading(true);
    setLoadError(false);
    listPackagesWithBonuses()
      .then(setPackages)
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);


  const basePackage = packages.find((pkg) => pkg.credits === 1);
  // The smallest package with a bonus, for the cards without one ("From 30 Credits").
  const firstBonus = packages.filter((pkg) => pkg.bookmarkBonus > 0).sort((a, b) => a.credits - b.credits)[0];

  const cards = (
    <>
      <div className={styles.pkgsWrap}>
        <div className={styles.pkgs} style={{ '--pkg-count': packages.length }}>
          {packages.map((pkg) => {
            const savings = savingsPercent(pkg, basePackage);
            // What the same Credits would cost one by one, less this package's price.
            const saved = basePackage && pkg.id !== basePackage.id
              ? Math.round(basePackage.pricePerCredit * pkg.credits - pkg.price)
              : 0;
            const price = formatPrice(pkg.price, pkg.currency);
            return (
              <article
                key={pkg.id}
                className={`${styles.pkg} ${pkg.popular ? styles.pop : ''}`}
                aria-label={`${pkg.name}: ${formatCredits(pkg.credits)} for ${price}`}
              >
                {pkg.popular && (
                  <span className={styles.pkgBadge}><Icon name="Star" size={12} fill="currentColor" />Most popular</span>
                )}

                <div className={styles.pkgHead}>
                  <h3 className={styles.pkgName}>{pkg.name}</h3>
                  {savings > 0 && <span className={styles.pkgSaveBadge}>Save {savings}%</span>}
                </div>

                <p className={styles.pkgBig}>
                  <Coin big />
                  <b>{formatNumber(pkg.credits)}</b>
                  <span>{creditWord(pkg.credits)}</span>
                </p>

                <div className={styles.pkgPriceBlock}>
                  <p className={styles.pkgPrice}>{price}</p>
                  <p className={styles.pkgPriceSub}>
                    {saved > 0 ? (
                      <>{formatPrice(pkg.pricePerCredit, pkg.currency, { cents: true })} per Credit · <b>save {formatPrice(saved, pkg.currency)}</b></>
                    ) : 'Pay as you go'}
                  </p>
                </div>

                {/* Every card has the box, so the Buy buttons line up; without a bonus it says where bonuses start. */}
                {firstBonus && (pkg.bookmarkBonus > 0 ? (
                  <div className={styles.pkgBonus}>
                    <span className={styles.pkgBonusIcon}><Icon name="Bookmark" size={15} strokeWidth={2.2} /></span>
                    <span className={styles.pkgBonusText}>
                      <b>+{formatNumber(pkg.bookmarkBonus)} bookmarks</b>
                      <span>Bonus for {pkg.bookmarkBonusMonths} months</span>
                    </span>
                  </div>
                ) : (
                  <div className={`${styles.pkgBonus} ${styles.pkgBonusNone}`}>
                    <span className={styles.pkgBonusIcon}><Icon name="Bookmark" size={15} strokeWidth={2.2} /></span>
                    <span className={styles.pkgBonusText}>
                      <b>No bookmark bonus</b>
                      <span>From {formatCredits(firstBonus.credits)}</span>
                    </span>
                  </div>
                ))}

                {viewOnly ? (
                  <p className={styles.pkgSoon}>Available when Search opens</p>
                ) : (
                  <button
                    type="button"
                    className={`${styles.pkgBtn} ${pkg.popular ? styles.pop : ''}`}
                    onClick={() => onPurchase(pkg)}
                  >
                    {/* A card, not a cart: Buy now goes straight to payment (Paddle), there is no cart step. */}
                    <Icon name="CreditCard" size={17} />Buy now
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {currencyNote && <p className={styles.pkgsNote}>* {currencyNote}</p>}
    </>
  );

  return (
    <div>
      {viewOnly && (
        <p className={styles.pkgsGift}>
          <span className={`${styles.chip} ${styles.chipGreen}`} aria-hidden="true"><Icon name="Gift" size={18} /></span>
          <span><b>1 free Credit for your company.</b> You get it when Search opens for you.</span>
        </p>
      )}

      <PackagesHead viewOnly={viewOnly} />

      <ContentSwap id={loadError ? 'failed' : 'packages'} fallback={<PackagesLoading />}>
        {!loading && (loadError ? (
          <div className={styles.lbaLoadError} role="alert">
            <Icon name="CloudOff" size={20} />
            <span>Couldn’t load the packages.</span>
            <button type="button" className={styles.btnGhost} onClick={load}>Try again</button>
          </div>
        ) : cards)}
      </ContentSwap>

      <ul className={styles.paynote}>
        {payNotes.map((note) => (
          <li key={note.title}>
            <span className={`${styles.chip} ${styles[note.chip]}`} aria-hidden="true">
              <Icon name={note.icon} size={18} />
            </span>
            <span className={styles.paynoteText}>
              <b>{note.title}</b>
              <span>{note.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CreditPackages;
