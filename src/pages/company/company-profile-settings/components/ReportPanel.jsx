import { useId, useState } from 'react';
import AutoTextarea from 'components/ui/AutoTextarea';
import { cn } from 'utils/cn';
import { FlagIcon, InfoIcon } from '../../../candidate/company-details/components/icons';
import styles from '../styles/company.module.scss';

const DETAILS_MAX = 500;

/**
 * Reporting a text that breaks a review rule: a rating or an answer (company), or a company's reply (candidate).
 * `onSend(reason, details)` sends it, and what went wrong with it stays here (`error(err)` words it).
 */
const ReportPanel = ({ title, reasons, placeholder, note, error: errorOf, onSend, onClose }) => {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const uid = useId();

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await onSend(reason, details.trim());
      onClose();
    } catch (err) {
      setError(errorOf(err, 'Could not send your report — please try again.'));
      setBusy(false);
    }
  };

  return (
    <div className={cn(styles.rcPanel, styles.rcPanelReport)}>
      <div className={styles.rcReportHead}>
        <span className={styles.rcReportIcon} aria-hidden="true"><FlagIcon /></span>
        <div className={styles.rcReportTitles}>
          <span className={styles.rcReportTitle}>{title}</span>
          <span className={styles.rcReportSub} id={`${uid}-rule`}>Which rule does it break?</span>
        </div>
      </div>
      <div className={styles.rcOpts} role="radiogroup" aria-labelledby={`${uid}-rule`}>
        {reasons.map((r) => (
          <label key={r.value} className={cn(styles.rcOpt, reason === r.value && styles.rcOptOn)}>
            <input
              type="radio"
              name={`${uid}-reason`}
              value={r.value}
              checked={reason === r.value}
              onChange={() => setReason(r.value)}
              disabled={busy}
            />
            <span className={styles.rcOptRing} aria-hidden="true" />
            {r.label}
          </label>
        ))}
      </div>
      <label className={cn(styles.rcField, styles.rcFieldDetails)}>
        <span className={styles.rcFieldLabel}>Details <span className={styles.rcOptional}>· optional</span></span>
        <AutoTextarea
          rows={2}
          className={cn(styles.rcTextarea, styles.rcTextareaSm)}
          value={details}
          maxLength={DETAILS_MAX}
          onChange={(e) => setDetails(e.target.value)}
          placeholder={placeholder}
          disabled={busy}
        />
      </label>
      {error && <p className={styles.rcError} role="alert">{error}</p>}
      <div className={styles.rcPanelFoot}>
        <span className={cn(styles.rcNote, styles.rcNoteWide)}>
          <InfoIcon />
          <span>{note}</span>
        </span>
        <div className={styles.rcBtns}>
          <button type="button" className={styles.btnSm} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={styles.rcSendReport} onClick={send} disabled={!reason || busy}>
            <FlagIcon width={2.1} />
            {busy ? 'Sending…' : 'Send report'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportPanel;
