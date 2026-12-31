import { useMemo, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { getTimezoneOptions } from 'utils/timezones';
import { COMPANY_LEGAL } from 'pages/landing/legal/legalSummaries';
import ChangeEmailModal from './ChangeEmailModal';
import LegalCard from './LegalCard';
import NumberFormatField from './NumberFormatField';
import PasswordGroup from './PasswordGroup';
import SectionHead from './SectionHead';
import YourDevicesCard from './YourDevicesCard';
import { FieldError, Group, Hint } from './FormBits';
import styles from '../styles/company.module.scss';

// Account deletion is company-wide (owner-only); language and security are each person's own.
// There's no billing currency to pick: credits are priced and paid in EUR.
// Saved with the page header's Save button on desktop, the one at the bottom on phones.
const AccountPreferencesTab = ({
  preferences,
  onPreferencesChange,
  onSave,
  isSaving,
  onDeleteAccount,
  onLoginEmailChanged,
  fireToast,
  isOwner,
}) => {
  const [showEmailModal, setShowEmailModal] = useState(false);
  // Bumped after a password change so the devices list drops the signed-out ones.
  const [devicesKey, setDevicesKey] = useState(0);

  // Recruiters can't clear their name (they gave it when accepting the invite); the owner's is optional.
  const nameMissing = !isOwner && !preferences?.name?.trim();

  const handlePreferenceChange = (key, value) => {
    onPreferencesChange({ ...preferences, [key]: value });
  };

  const timezoneOptions = useMemo(() => getTimezoneOptions(preferences?.timezone), [preferences?.timezone]);

  const lock = <span className={styles.inputLock} title="Can't be changed here"><Icon name="Lock" size={15} /></span>;

  return (
    <div className={styles.stack}>
      {/* Your profile — the name teammates see on what you unlock, save and buy */}
      <div className={styles.card}>
        <SectionHead icon="UserRound" title="Your profile" subtitle="How you appear to your team." />

        <div className={styles.form2}>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="profileName">
              Your name {!isOwner && <span className={styles.req}>*</span>}
            </label>
            <div className={styles.inputIcon}>
              <Icon name="User" size={16} />
              <input
                id="profileName"
                className={nameMissing ? `${styles.finput} ${styles.finvalid}` : styles.finput}
                type="text"
                maxLength={100}
                placeholder="e.g. Jane Smith"
                value={preferences?.name || ''}
                aria-invalid={nameMissing}
                onChange={(e) => handlePreferenceChange('name', e.target.value)}
              />
            </div>
            {nameMissing && <FieldError>Your name is required.</FieldError>}
            <Hint>
              Your team sees it next to what you unlock, save and buy.{isOwner && ' Without a name, they see your email.'}
            </Hint>
          </div>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="profileEmail">Login email</label>
            <div className={styles.inputAction}>
              <div className={`${styles.inputIcon} ${styles.inputIconR}`}>
                <Icon name="Mail" size={16} />
                <input id="profileEmail" className={styles.finput} type="email" value={preferences?.email || ''} disabled />
                {lock}
              </div>
              <button type="button" className={styles.btnSm} style={{ height: 42 }} onClick={() => setShowEmailModal(true)}>
                Change
              </button>
            </div>
            <Hint>You sign in with this email.</Hint>
          </div>
        </div>
      </div>

      <ChangeEmailModal
        isVisible={showEmailModal}
        currentEmail={preferences?.email}
        isOwner={isOwner}
        onClose={() => setShowEmailModal(false)}
        onChanged={(email) => {
          setShowEmailModal(false);
          onLoginEmailChanged?.(email);
        }}
      />

      {/* Language, region and numbers */}
      <div className={styles.card}>
        <SectionHead icon="Globe" title="Language, region and numbers" subtitle="How the platform is shown to you." />

        <div className={styles.form3}>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="interfaceLanguage">Interface language</label>
            <div className={`${styles.inputIcon} ${styles.inputIconR}`}>
              <Icon name="Languages" size={16} />
              <input id="interfaceLanguage" className={styles.finput} type="text" value="English" disabled />
              {lock}
            </div>
            <Hint>More languages are on the way.</Hint>
          </div>

          <div className={styles.field}>
            <label className={styles.flabel}>Time zone</label>
            <Select
              value={preferences?.timezone}
              onChange={(value) => handlePreferenceChange('timezone', value)}
              options={timezoneOptions}
              searchable
            />
          </div>

          <NumberFormatField
            value={preferences?.numberFormat}
            onChange={(value) => handlePreferenceChange('numberFormat', value)}
            hint="Only for you. Everyone on your team picks their own."
          />
        </div>
      </div>

      <YourDevicesCard fireToast={fireToast} refreshKey={devicesKey} limit={3} />

      {/* Data & Security */}
      <div className={styles.card}>
        <SectionHead icon="ShieldCheck" title="Data and security" subtitle="Keep your account safe." />

        <PasswordGroup fireToast={fireToast} onChanged={() => setDevicesKey((k) => k + 1)} />

        <Group label="Sign-in protection" grid={false}>
          <div className={styles.switchRow}>
            <div className={styles.switchText}>
              <b id="tfaLabel">Two-factor authentication (2FA)</b>
              <span>Add an extra layer of security to your account</span>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                role="switch"
                aria-labelledby="tfaLabel"
                checked={!!preferences?.twoFactorEnabled}
                onChange={(e) => handlePreferenceChange('twoFactorEnabled', e?.target?.checked)}
              />
              <span className={styles.toggleTrack}></span>
            </label>
          </div>
        </Group>

        {isOwner && (
          <Group label="Danger zone" grid={false}>
            <div className={styles.dangerBox}>
              <span className={styles.dangerIcon} aria-hidden="true"><Icon name="Trash2" size={18} /></span>
              <div className={styles.dangerText}>
                <b>Delete company account</b>
                <span>Removes the company profile and any remaining Credits. Everyone on your team loses access.</span>
              </div>
              <button type="button" className={styles.btnRedGhost} onClick={onDeleteAccount}>Delete account…</button>
            </div>
          </Group>
        )}
      </div>

      {/* The legal pages, also on the Help page (Terms and policies; user, 2026-12-22). */}
      <LegalCard docs={COMPANY_LEGAL} title="Terms and policies" subtitle="The rules of Talentmon, your data, and refunds." />

      {/* Phones/tablets only — on desktop the page header's Save is always in view */}
      <div className={styles.saveBottom}>
        <button className={styles.btnPrimary} onClick={onSave} disabled={isSaving}>
          <Icon name="Save" size={16} />{isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
};

export default AccountPreferencesTab;
