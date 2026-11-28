import React, { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { creditWord } from 'utils/formatCredits';
import { checkoutCurrencyNote, formatPrice, getPackageBookmarkBonuses, listPackages, packageToFrontend } from '../creditsApi';
import styles from '../styles/credits.module.scss';

/** Whole-percent saving per unlock against the 1-Credit package, rounded down so it's never overstated. */
const savingsPercent = (pkg, base) => {
  if (!base || pkg.id === base.id) return 0;
  return Math.floor((1 - pkg.pricePerCredit / base.pricePerCredit) * 100 + 1e-9);
};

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
const PackagesHead = () => (
  <div className={styles.pkgsHead}>
    <div className={styles.pkgsTitle}>
      <h2>Choose a Credits package</h2>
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

const CreditPackages = ({ onPurchase }) => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  // Paying in another currency than the EUR prices: one note under the packages says how it's charged.
  const { company } = useCurrentUser();
  const currencyNote = checkoutCurrencyNote(company?.paymentCurrency);

  useEffect(() => {
    // Bonuses are optional decoration — packages still render if that call fails.
    Promise.all([listPackages(), getPackageBookmarkBonuses().catch(() => null)])
      .then(([rows, bonuses]) => {
        const bonusById = new Map((bonuses?.packages || []).map((b) => [b.packageId, b.bookmarks]));
        setPackages(
          rows.map((row) => ({
            ...packageToFrontend(row),
            bookmarkBonus: bonusById.get(row.id) || 0,
            bookmarkBonusMonths: bonuses?.validMonths || 0,
          })),
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div>
        <PackagesHead />
        <p style={{ color: '#8693A0' }}>Loading packages…</p>
      </div>
    );
  }

  const basePackage = packages.find((pkg) => pkg.credits === 1);
  // The smallest package with a bonus, for the cards without one ("From 30 Credits").
  const firstBonus = packages.filter((pkg) => pkg.bookmarkBonus > 0).sort((a, b) => a.credits - b.credits)[0];

  return (
    <div>
      <PackagesHead />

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
                aria-label={`${pkg.name}: ${pkg.credits} ${creditWord(pkg.credits)} for ${price}`}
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
                  <b>{pkg.credits}</b>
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
                      <b>+{pkg.bookmarkBonus} bookmarks</b>
                      <span>Bonus for {pkg.bookmarkBonusMonths} months</span>
                    </span>
                  </div>
                ) : (
                  <div className={`${styles.pkgBonus} ${styles.pkgBonusNone}`}>
                    <span className={styles.pkgBonusIcon}><Icon name="Bookmark" size={15} strokeWidth={2.2} /></span>
                    <span className={styles.pkgBonusText}>
                      <b>No bookmark bonus</b>
                      <span>From {firstBonus.credits} {creditWord(firstBonus.credits)}</span>
                    </span>
                  </div>
                ))}

                <button
                  type="button"
                  className={`${styles.pkgBtn} ${pkg.popular ? styles.pop : ''}`}
                  onClick={() => onPurchase(pkg)}
                >
                  {/* A card, not a cart: Buy now goes straight to payment (Paddle), there is no cart step. */}
                  <Icon name="CreditCard" size={17} />Buy now
                </button>
              </article>
            );
          })}
        </div>
      </div>

      {currencyNote && <p className={styles.pkgsNote}>* {currencyNote}</p>}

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
