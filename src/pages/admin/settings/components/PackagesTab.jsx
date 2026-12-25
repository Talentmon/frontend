import { useState } from 'react';
import Icon from 'components/AppIcon';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { setCreditPackagePrice, eurCents2 } from '../../adminApi';
import s from '../settings.module.scss';

/** The package's price in EUR cents: the one currency credits are sold in (Paddle converts at checkout). */
const priceOf = (pkg) => pkg.prices?.find((p) => p.currency === 'EUR')?.priceCents ?? null;
const priceField = (cents) => (cents === null ? '' : (cents / 100).toFixed(2));

/** One package and its price. A typed price does nothing until Save, and `onSave` asks once more. */
const PackageRow = ({ pkg, canEdit, onSave }) => {
  const current = priceOf(pkg);
  const [value, setValue] = useState(priceField(current));
  const [busy, setBusy] = useState(false);
  const cents = Math.round(Number(value) * 100);
  const changed = value !== '' && cents > 0 && cents !== current;

  const submit = async (e) => {
    e.preventDefault();
    if (!changed || busy) return;
    setBusy(true);
    const saved = await onSave(pkg, cents);
    if (saved) setValue(priceField(priceOf(saved)));
    setBusy(false);
  };

  return (
    <li className={styles.devRow}>
      <form className={`${s.package} ${canEdit ? '' : s.readOnly}`} onSubmit={submit} aria-label={pkg.name} noValidate>
        <span className={styles.devIcon} aria-hidden="true"><Icon name="Coins" size={18} /></span>
        <div className={s.packageText}>
          <div className={styles.devTitle}>
            {pkg.name}
            {pkg.popular && <span className={styles.devBadge}>Most popular</span>}
          </div>
          <div className={styles.devMeta}>{pkg.credits} {pkg.credits === 1 ? 'Credit' : 'Credits'}</div>
        </div>
        <div className={`${styles.inputIcon} ${s.price}`}>
          <Icon name="Euro" size={16} />
          <input
            className={styles.finput}
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            aria-label={`${pkg.name} price in euros`}
            value={value}
            disabled={!canEdit || busy}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        {canEdit && (
          <button type="submit" className={`${changed ? styles.btnGold : styles.btnSm} ${s.packageSave}`} disabled={!changed || busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        )}
      </form>
    </li>
  );
};

/** What companies pay for credits. Only the Owner changes a price; it goes live at once. */
const PackagesTab = ({ packages, onPackagesChange, isOwner, fireToast }) => {
  const [confirmDialog, askConfirm] = useConfirmDialog();

  // Goes live at once: Paddle first, then our own copy. Returns the saved package, or null.
  const savePrice = async (pkg, priceCents) => {
    const before = priceOf(pkg);
    const ok = await askConfirm({
      title: `Change the price of ${pkg.name}?`,
      message: `${before === null ? 'No price yet' : eurCents2(before)} → ${eurCents2(priceCents)}\n\nCompanies see and pay the new price right away, here and in Paddle. Credits already bought stay as they are.`,
      confirmLabel: 'Change price',
    });
    if (!ok) return null;
    try {
      const updated = await setCreditPackagePrice(pkg.id, 'EUR', priceCents);
      onPackagesChange((prev) => prev.map((p) => (p.id === pkg.id ? updated : p)));
      fireToast(`${updated.name} now costs ${eurCents2(priceOf(updated))}`);
      return updated;
    } catch (err) {
      fireToast(err?.response?.data?.message || 'Could not update package price — please try again.', 'error');
      return null;
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.card}>
        <SectionHead icon="Coins" title="Credit packages" subtitle="What companies pay for Credits, in euros, VAT included." />

        <ul className={styles.devList}>
          {packages.map((pkg) => (
            <PackageRow key={pkg.id} pkg={pkg} canEdit={isOwner} onSave={savePrice} />
          ))}
        </ul>

        <ul className={styles.bullets}>
          <li>A new price is live as soon as you confirm it, here and in Paddle.</li>
          <li>Paddle can show and charge the buyer in their own currency at checkout.</li>
          <li>Credits already bought stay as they are.</li>
        </ul>
      </div>

      {!isOwner && (
        <div className={styles.readOnlyNote}>
          <Icon name="Lock" size={15} />
          Only the Owner can change prices.
        </div>
      )}
      {confirmDialog}
    </div>
  );
};

export default PackagesTab;
