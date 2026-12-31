import { useState } from 'react';
import Icon from 'components/AppIcon';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { formatCredits } from 'utils/formatCredits';
import { setCreditPackagePrice, eurCents2, updateCreditPackage } from '../../adminApi';
import { centsField, toCents } from 'utils/numbers';
import s from '../settings.module.scss';

/** The package's price in EUR cents: the one currency credits are sold in (Paddle converts at checkout). */
const priceOf = (pkg) => pkg.prices?.find((p) => p.currency === 'EUR')?.priceCents ?? null;
const priceField = (cents) => (cents === null ? '' : centsField(cents));

/** One package and its price. A typed price does nothing until Save, and `onSave` asks once more, as `onChange` does. */
const PackageRow = ({ pkg, canEdit, lastOnSale, onSave, onChange }) => {
  const current = priceOf(pkg);
  const [value, setValue] = useState(priceField(current));
  const [busy, setBusy] = useState(false);
  const cents = toCents(value);
  const changed = cents > 0 && cents !== current;

  const submit = async (e) => {
    e.preventDefault();
    if (!changed || busy) return;
    setBusy(true);
    const saved = await onSave(pkg, cents);
    if (saved) setValue(priceField(priceOf(saved)));
    setBusy(false);
  };

  const change = async (dto) => {
    setBusy(true);
    await onChange(pkg, dto);
    setBusy(false);
  };

  return (
    <li className={styles.devRow}>
      <form className={`${s.package} ${canEdit ? '' : s.readOnly} ${pkg.active ? '' : s.offSale}`} onSubmit={submit} aria-label={pkg.name} noValidate>
        <span className={styles.devIcon} aria-hidden="true"><Icon name="Coins" size={18} /></span>
        <div className={s.packageText}>
          <div className={styles.devTitle}>
            {pkg.name}
            {pkg.popular && <span className={styles.devBadge}>Most popular</span>}
            {!pkg.active && <span className={s.offBadge}>Not on sale</span>}
          </div>
          <div className={`${styles.devMeta} ${s.packageMeta}`}>
            <span>{formatCredits(pkg.credits)}</span>
            {canEdit && pkg.active && !pkg.popular && (
              <button type="button" className={s.makePopular} disabled={busy} onClick={() => change({ popular: true })}><Icon name="Star" size={13} />Make it most popular</button>
            )}
          </div>
        </div>
        {canEdit && (
          <label className={`${styles.toggle} ${s.onSale}`} title={lastOnSale ? 'At least one package has to stay on sale.' : undefined}>
            <input type="checkbox" role="switch" aria-label={`${pkg.name} is on sale`} checked={pkg.active} disabled={busy || lastOnSale} onChange={(e) => change({ active: e.target.checked })} />
            <span className={styles.toggleTrack}></span>
          </label>
        )}
        <div className={`${styles.inputIcon} ${s.price}`}>
          <Icon name="Euro" size={16} />
          <input
            className={styles.finput}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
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

const QUESTION = {
  popular: (pkg, now) => ({
    title: `Make ${pkg.name} the most popular one?`,
    message: `The “Most popular” mark${now ? ` moves from ${now.name} to` : ' goes on'} ${pkg.name}, on the public page and where companies buy Credits. It is also the package picked first in the quick top-up.`,
    confirmLabel: 'Make it most popular',
    done: `${pkg.name} is now the most popular one`,
  }),
  off: (pkg) => ({
    title: `Take ${pkg.name} off sale?`,
    message: `Companies and visitors don’t see it any more, and nobody can buy it.${pkg.popular ? ' It also loses the “Most popular” mark.' : ''}\n\nCredits already bought stay as they are, and you can put it back on sale at any time.`,
    confirmLabel: 'Take it off sale',
    done: `${pkg.name} is off sale`,
  }),
  on: (pkg) => ({
    title: `Put ${pkg.name} back on sale?`,
    message: `Companies see it and can buy it right away${priceOf(pkg) === null ? ', once it has a price' : `, for ${eurCents2(priceOf(pkg))}`}.`,
    confirmLabel: 'Put it on sale',
    done: `${pkg.name} is on sale again`,
  }),
};

/** What companies pay for credits, and what is on sale. Only the Owner changes it; it goes live at once. */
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

  // On sale or not, or the most popular one
  const change = async (pkg, dto) => {
    const { done, ...question } = QUESTION[dto.popular ? 'popular' : dto.active ? 'on' : 'off'](pkg, packages.find((p) => p.popular));
    if (!(await askConfirm(question))) return;
    try {
      onPackagesChange(await updateCreditPackage(pkg.id, dto));
      fireToast(done);
    } catch (err) {
      fireToast(err?.response?.data?.message || 'Could not change the package — please try again.', 'error');
    }
  };
  const onSale = packages.filter((p) => p.active).length;

  return (
    <div className={styles.stack}>
      <div className={styles.card}>
        <SectionHead icon="Coins" title="Credit packages" subtitle="What companies pay for Credits, in euros, VAT included." />

        <ul className={styles.devList}>
          {packages.map((pkg) => (
            <PackageRow key={pkg.id} pkg={pkg} canEdit={isOwner} lastOnSale={pkg.active && onSale === 1} onSave={savePrice} onChange={change} />
          ))}
        </ul>

        <ul className={styles.bullets}>
          <li>A new price is live as soon as you confirm it, here and in Paddle.</li>
          <li>Paddle can show and charge the buyer in their own currency at checkout.</li>
          <li>A package switched off isn’t shown or sold to anyone. Credits already bought stay as they are.</li>
        </ul>
      </div>

      {!isOwner && (
        <div className={styles.readOnlyNote}>
          <Icon name="Lock" size={15} />
          Only the Owner can change packages and prices.
        </div>
      )}
      {confirmDialog}
    </div>
  );
};

export default PackagesTab;
