import { useMemo, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { getTimezoneOptions } from 'utils/timezones';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import ChangeEmailModal from 'pages/company/company-profile-settings/components/ChangeEmailModal';
import YourDevicesCard from 'pages/company/company-profile-settings/components/YourDevicesCard';
import { Group, Hint } from 'pages/company/company-profile-settings/components/FormBits';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { pauseAccount } from '../settingsApi';
import PasswordGroup from './PasswordGroup';
import SignInHistoryCard from './SignInHistoryCard';
import s from '../styles/settings.module.scss';

/**
 * The company Account settings for the one person a candidate account has:
 * login email and phone, language and time zone, devices, sign-ins, password,
 * then Pause and Delete. The phone is saved with the page's
 * Save; everything else saves as soon as it changes.
 */
const AccountTab = ({
  email,
  phone,
  onPhoneChange,
  prefs,
  onSavePrefs,
  onSave,
  isSaving,
  onLoginEmailChanged,
  onDeleteAccount,
  fireToast,
}) => {
  const [showEmailModal, setShowEmailModal] = useState(false);
  // Bumped after a password change so the devices list drops the signed-out ones.
  const [devicesKey, setDevicesKey] = useState(0);
  const [pausing, setPausing] = useState(false);

  const timezoneOptions = useMemo(() => getTimezoneOptions(prefs?.timezone), [prefs?.timezone]);

  const handlePause = async () => {
    setPausing(true);
    try {
      await pauseAccount();
      fireToast('Account paused — hidden from company search');
    } catch {
      fireToast('Could not pause account — please try again.', 'error');
    } finally {
      setPausing(false);
    }
  };

  const lock = <span className={styles.inputLock} title="Can't be changed here"><Icon name="Lock" size={15} /></span>;

  return (
    <div className={styles.stack}>
      {/* Your profile — the login and the phone companies reach you on */}
      <div className={styles.card}>
        <SectionHead icon="UserRound" title="Your profile" subtitle="How you sign in and how companies reach you." />

        <div className={styles.form2}>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="profileEmail">Login email</label>
            <div className={styles.inputAction}>
              <div className={`${styles.inputIcon} ${styles.inputIconR}`}>
                <Icon name="Mail" size={16} />
                <input id="profileEmail" className={styles.finput} type="email" value={email || ''} disabled />
                {lock}
              </div>
              <button type="button" className={styles.btnSm} style={{ height: 42 }} onClick={() => setShowEmailModal(true)}>
                Change
              </button>
            </div>
            <Hint>You sign in with this email.</Hint>
          </div>
          <div className={styles.field}>
            <label className={styles.flabel} htmlFor="profilePhone">Phone</label>
            <div className={styles.inputIcon}>
              <Icon name="Phone" size={16} />
              <input
                id="profilePhone"
                className={styles.finput}
                type="tel"
                autoComplete="tel"
                placeholder="e.g. 64 123 4567"
                value={phone}
                onChange={(e) => onPhoneChange(e.target.value)}
              />
            </div>
            <Hint>Companies that unlock you see it, with the rest of your CV.</Hint>
          </div>
        </div>
      </div>

      <ChangeEmailModal
        isVisible={showEmailModal}
        currentEmail={email}
        isOwner={false}
        onClose={() => setShowEmailModal(false)}
        onChanged={(next) => {
          setShowEmailModal(false);
          onLoginEmailChanged?.(next);
        }}
      />

      {/* Language & Region */}
      <div className={styles.card}>
        <SectionHead icon="Globe" title="Language and region" subtitle="How the platform is shown to you." />

        <div className={styles.form2}>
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
              value={prefs?.timezone || 'Europe/Belgrade'}
              onChange={(value) => onSavePrefs({ timezone: value })}
              options={timezoneOptions}
              searchable
            />
          </div>
        </div>
      </div>

      <YourDevicesCard fireToast={fireToast} refreshKey={devicesKey} limit={5} />

      <SignInHistoryCard refreshKey={devicesKey} />

      {/* Data & Security */}
      <div className={styles.card}>
        <SectionHead icon="ShieldCheck" title="Data and security" subtitle="Keep your account safe." />

        <PasswordGroup fireToast={fireToast} onChanged={() => setDevicesKey((k) => k + 1)} />

        <Group label="Danger zone" grid={false}>
          <div className={s.zone}>
            <div className={`${styles.dangerBox} ${s.pauseBox}`}>
              <span className={`${styles.dangerIcon} ${s.pauseIcon}`} aria-hidden="true"><Icon name="CirclePause" size={18} /></span>
              <div className={`${styles.dangerText} ${s.pauseText}`}>
                <b>Pause account</b>
                <span>Hides your profile from companies for a while. You can come back anytime.</span>
              </div>
              <button type="button" className={styles.btnSm} disabled={pausing} onClick={handlePause}>
                {pausing ? 'Pausing…' : 'Pause'}
              </button>
            </div>
            <div className={styles.dangerBox}>
              <span className={styles.dangerIcon} aria-hidden="true"><Icon name="Trash2" size={18} /></span>
              <div className={styles.dangerText}>
                <b>Delete account</b>
                <span>Permanently deletes your profile, CV and sign-in history. Companies that unlocked you keep what they unlocked.</span>
              </div>
              <button type="button" className={styles.btnRedGhost} onClick={onDeleteAccount}>Delete account…</button>
            </div>
          </div>
        </Group>
      </div>

      {/* Phones/tablets only — on desktop the page header's Save is always in view */}
      <div className={styles.saveBottom}>
        <button className={styles.btnPrimary} onClick={onSave} disabled={isSaving}>
          <Icon name="Save" size={16} />{isSaving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
};

export default AccountTab;
