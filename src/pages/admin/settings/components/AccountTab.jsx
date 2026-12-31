import { useMemo, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { numberFormat } from 'utils/numbers';
import { getTimezoneOptions } from 'utils/timezones';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import YourDevicesCard from 'pages/company/company-profile-settings/components/YourDevicesCard';
import { Group, Hint } from 'pages/company/company-profile-settings/components/FormBits';
import NumberFormatField from 'pages/company/company-profile-settings/components/NumberFormatField';
import PasswordGroup from 'pages/company/company-profile-settings/components/PasswordGroup';
import SignInHistoryCard from 'pages/candidate/candidate-settings/components/SignInHistoryCard';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { getSessions, ROLE_LABEL } from '../../adminApi';

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'sr', label: 'Srpski (latinica)' },
];

/**
 * The admin's own account, in the order of the company and candidate Account
 * settings: profile, language, region and numbers, devices, sign-ins, password, 2FA. The
 * name is saved with the page's Save, the password with its own button; everything
 * else saves as soon as it changes.
 */
const AccountTab = ({ me, name, onNameChange, onSavePrefs, onSave, isSaving, fireToast }) => {
  const { saveNumberFormat } = useCurrentUser();
  // Bumped after a password change so the cards below drop the devices it signed out.
  const [devicesKey, setDevicesKey] = useState(0);
  const timezoneOptions = useMemo(() => getTimezoneOptions(me.timezone), [me.timezone]);

  return (
    <div className={styles.stack}>
      <div className={styles.card}>
        <SectionHead
          icon="UserRound"
          title="Your profile"
          subtitle="Only you and other admins see this."
          aside={<span className={`${styles.roleBadge} ${me.role === 'OWNER' ? styles.owner : ''}`}>{ROLE_LABEL[me.role] || me.role}</span>}
        />

        <div className={styles.form2}>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="profileName">Full name</label>
            <div className={styles.inputIcon}>
              <Icon name="UserRound" size={16} />
              <input
                id="profileName"
                className={styles.finput}
                type="text"
                autoComplete="name"
                maxLength={200}
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
              />
            </div>
            <Hint>Shown in the top bar.</Hint>
          </div>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="profileEmail">Login email</label>
            <div className={`${styles.inputIcon} ${styles.inputIconR}`}>
              <Icon name="Mail" size={16} />
              <input id="profileEmail" className={styles.finput} type="email" value={me.email || ''} disabled />
              <span className={styles.inputLock} title="Can't be changed here"><Icon name="Lock" size={15} /></span>
            </div>
            <Hint>You sign in with this email.</Hint>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <SectionHead icon="Globe" title="Language, region and numbers" subtitle="How the platform is shown to you." />

        <div className={styles.form3}>
          <div className={styles.field}>
            <span className={styles.flabel}>Interface language</span>
            <Select
              aria-label="Interface language"
              value={me.language || 'en'}
              onChange={(language) => onSavePrefs({ language })}
              options={LANGUAGE_OPTIONS}
            />
            <Hint>The admin is in English for now.</Hint>
          </div>
          <div className={styles.field}>
            <span className={styles.flabel}>Time zone</span>
            <Select
              aria-label="Time zone"
              value={me.timezone || 'Europe/Belgrade'}
              onChange={(timezone) => onSavePrefs({ timezone })}
              options={timezoneOptions}
              searchable
            />
            <Hint>The dashboard’s months and periods follow it.</Hint>
          </div>
          <NumberFormatField
            value={numberFormat()}
            onChange={(next) => saveNumberFormat(next).catch(() => fireToast('Could not save — please try again.', 'error'))}
            hint="Only for you. Other admins pick their own."
          />
        </div>
      </div>

      <YourDevicesCard fireToast={fireToast} refreshKey={devicesKey} limit={3} />

      <SignInHistoryCard load={getSessions} refreshKey={devicesKey} />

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
                checked={!!me.twoFactorEnabled}
                onChange={(e) => onSavePrefs({ twoFactorEnabled: e.target.checked })}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
        </Group>
      </div>

      {/* Phones/tablets only — on desktop the page header's Save is always in view */}
      <div className={styles.saveBottom}>
        <button type="button" className={styles.btnPrimary} onClick={onSave} disabled={isSaving}>
          <Icon name="Save" size={16} />{isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
};

export default AccountTab;
