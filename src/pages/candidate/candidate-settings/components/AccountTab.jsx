import { useMemo, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import saveFile from 'utils/saveFile';
import { useCurrentUser } from 'lib/CurrentUserContext';
import { numberFormat } from 'utils/numbers';
import { getTimezoneOptions } from 'utils/timezones';
import { PHONE_CODES, DEFAULT_PHONE_CODE } from 'pages/candidate/candidate-profile/edit/data';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import ChangeEmailModal from 'pages/company/company-profile-settings/components/ChangeEmailModal';
import YourDevicesCard from 'pages/company/company-profile-settings/components/YourDevicesCard';
import { Group, Hint } from 'pages/company/company-profile-settings/components/FormBits';
import NumberFormatField from 'pages/company/company-profile-settings/components/NumberFormatField';
import PasswordGroup from 'pages/company/company-profile-settings/components/PasswordGroup';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { getMyData, pauseAccount } from '../settingsApi';
import SignInHistoryCard from './SignInHistoryCard';
import s from '../styles/settings.module.scss';

// The CV editor's country codes, A–Z by country; searchable by country name or code.
const PHONE_CODES_SORTED = [...PHONE_CODES].sort((a, b) => a.country.localeCompare(b.country));
const phoneCodeOptions = PHONE_CODES_SORTED.map((c) => ({ value: c.iso, label: `${c.country} ${c.code}`, ...c }));

/**
 * The company Account settings for the one person a candidate account has:
 * login email and phone (the CV's: country code + number), language and time
 * zone, devices, sign-ins, password, a copy of their data, then Pause and Delete. The phone is saved
 * with the page's Save; everything else saves as soon as it changes.
 */
const AccountTab = ({
  email,
  phone,
  onPhoneChange,
  phoneCode,
  onPhoneCodeChange,
  prefs,
  onSavePrefs,
  onSave,
  isSaving,
  onLoginEmailChanged,
  onDeleteAccount,
  fireToast,
}) => {
  const { saveNumberFormat } = useCurrentUser();
  const [showEmailModal, setShowEmailModal] = useState(false);
  // Bumped after a password change so the devices list drops the signed-out ones.
  const [devicesKey, setDevicesKey] = useState(0);
  const [pausing, setPausing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const timezoneOptions = useMemo(() => getTimezoneOptions(prefs?.timezone), [prefs?.timezone]);

  // Some codes are shared (+1 Canada / United States, +44 UK / Jersey…), so the
  // options are keyed by country; the code is what's saved. The country picked
  // here stays shown; otherwise the first country with the saved code (as in the CV).
  const [pickedIso, setPickedIso] = useState(null);
  const codeIso = PHONE_CODES_SORTED.some((c) => c.iso === pickedIso && c.code === phoneCode)
    ? pickedIso
    : PHONE_CODES_SORTED.find((c) => c.code === phoneCode)?.iso;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      saveFile(await getMyData(), `talentmon-my-data-${new Date().toLocaleDateString('en-CA')}.xlsx`);
    } catch {
      fireToast('Could not make your file — please try again.', 'error');
    } finally {
      setDownloading(false);
    }
  };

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
            <div className={s.phoneGroup}>
              <Select
                className={s.phoneCode}
                aria-label="Country code"
                value={codeIso}
                onChange={(iso) => {
                  setPickedIso(iso);
                  onPhoneCodeChange(PHONE_CODES.find((c) => c.iso === iso)?.code || DEFAULT_PHONE_CODE);
                }}
                options={phoneCodeOptions}
                searchable
                fitOptions
                renderLabel={(option, where) => (
                  <span className={s.phoneOpt}>
                    <span className={`fi fis fi-${option.iso} ${s.phoneFlag}`} aria-hidden="true" />
                    <span>{option.code}</span>
                    {where === 'list' && <span className={s.phoneCountry}>{option.country}</span>}
                  </span>
                )}
              />
              <div className={styles.inputIcon}>
                <Icon name="Phone" size={16} />
                <input
                  id="profilePhone"
                  className={styles.finput}
                  type="tel"
                  autoComplete="tel-national"
                  placeholder="e.g. 64 123 4567"
                  value={phone}
                  onChange={(e) => onPhoneChange(e.target.value)}
                />
              </div>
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
              value={prefs?.timezone || 'Europe/Belgrade'}
              onChange={(value) => onSavePrefs({ timezone: value })}
              options={timezoneOptions}
              searchable
            />
          </div>

          <NumberFormatField
            value={numberFormat()}
            onChange={(next) => saveNumberFormat(next).catch(() => fireToast('Could not save — please try again.', 'error'))}
            hint="How salaries and other numbers are written for you."
          />
        </div>
      </div>

      <YourDevicesCard fireToast={fireToast} refreshKey={devicesKey} limit={3} />

      <SignInHistoryCard refreshKey={devicesKey} />

      {/* Data & Security */}
      <div className={styles.card}>
        <SectionHead icon="ShieldCheck" title="Data and security" subtitle="Keep your account safe." />

        <PasswordGroup fireToast={fireToast} onChanged={() => setDevicesKey((k) => k + 1)} />

        <Group label="Your data" grid={false}>
          <div className={`${styles.dangerBox} ${s.pauseBox}`}>
            <span className={`${styles.dangerIcon} ${s.pauseIcon}`} aria-hidden="true"><Icon name="Download" size={18} /></span>
            <div className={`${styles.dangerText} ${s.pauseText} ${s.plain}`}>
              <b>Download my data</b>
              <span>
                One Excel file with your CV, contact details, settings, reviews and messages.{' '}
                <a className={s.dataLink} href="/privacy-policy#your-rights" target="_blank" rel="noreferrer">What’s in it and what isn’t</a>
              </span>
            </div>
            <button type="button" className={styles.btnSm} disabled={downloading} onClick={handleDownload}>
              {downloading ? 'Preparing…' : 'Download'}
            </button>
          </div>
        </Group>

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
