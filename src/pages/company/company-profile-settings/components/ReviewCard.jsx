import { useState } from 'react';
import Icon from 'components/AppIcon';
import AutoTextarea from 'components/ui/AutoTextarea';
import Stars from '../../../candidate/company-details/Stars';
import { shownCats } from '../../../candidate/company-details/PublicReviewCard';
import { REPORT_REASONS, replyToReview, reportReview } from '../companyApi';
import styles from '../styles/company.module.scss';
import './previewStars.css';

const REPLY_MAX = 1500;
const DETAILS_MAX = 500;

const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

// Reply once (signed as the company, final) or report a review that breaks a rule.
const ReviewActions = ({ review, companyName, onChange }) => {
  const [mode, setMode] = useState(null); // 'reply' | 'report'
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setMode(null);
    setConfirming(false);
    setError('');
  };

  const run = async (action, fallback) => {
    setBusy(true);
    setError('');
    try {
      onChange(await action());
      close();
      setText('');
      setReason('');
      setDetails('');
    } catch (err) {
      setError(errorText(err, fallback));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  const reported = review.reportStatus === 'OPEN';
  const kept = review.reportStatus === 'KEPT';

  if (mode === 'reply') {
    return (
      <div className={styles.revForm}>
        <label className={styles.flabel} htmlFor={`reply-${review.id}`}>Your reply</label>
        <AutoTextarea
          id={`reply-${review.id}`}
          className={`${styles.ftext} ${styles.revTextarea}`}
          value={text}
          maxLength={REPLY_MAX}
          onChange={(e) => { setText(e.target.value); setConfirming(false); }}
          placeholder="Thank the candidate, explain, or say what you changed."
          disabled={busy}
        />
        <p className={styles.revFormNote}>
          Public, signed as {companyName || 'your company'}. One reply per review — it can’t be edited or deleted. The
          candidate can answer it once.
        </p>
        {error && <p className={styles.revFormError}>{error}</p>}
        <div className={styles.revFormBtns}>
          <button type="button" className={styles.btnSm} onClick={close} disabled={busy}>Cancel</button>
          {confirming ? (
            <button
              type="button"
              className={styles.btnGold}
              onClick={() => run(() => replyToReview(review.id, text.trim()), 'Could not send your reply — please try again.')}
              disabled={busy}
            >
              {busy ? 'Publishing…' : 'Yes, publish reply'}
            </button>
          ) : (
            <button type="button" className={styles.btnGold} onClick={() => setConfirming(true)} disabled={!text.trim()}>
              <Icon name="Send" size={15} />
              Publish reply
            </button>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'report') {
    return (
      <div className={styles.revForm}>
        <p className={styles.flabel}>Which rule does it break?</p>
        <div className={styles.revReasons} role="radiogroup" aria-label="Reason">
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className={`${styles.revReason} ${reason === r.value ? styles.on : ''}`}>
              <input type="radio" name={`reason-${review.id}`} value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} />
              {r.label}
            </label>
          ))}
        </div>
        <label className={styles.flabel} htmlFor={`details-${review.id}`}>Details <span className={styles.revOptional}>(optional)</span></label>
        <AutoTextarea
          id={`details-${review.id}`}
          className={`${styles.ftext} ${styles.revTextarea}`}
          value={details}
          maxLength={DETAILS_MAX}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="E.g. which part names a person."
          disabled={busy}
        />
        <p className={styles.revFormNote}>
          Talentmon checks the text against the review rules — not who is right. A review you disagree with stays; you
          can reply to it instead.
        </p>
        {error && <p className={styles.revFormError}>{error}</p>}
        <div className={styles.revFormBtns}>
          <button type="button" className={styles.btnSm} onClick={close} disabled={busy}>Cancel</button>
          <button
            type="button"
            className={styles.btnGold}
            onClick={() => run(() => reportReview(review.id, reason, details.trim()), 'Could not send your report — please try again.')}
            disabled={!reason || busy}
          >
            <Icon name="Flag" size={15} />
            {busy ? 'Sending…' : 'Send report'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.revActions}>
      {review.canReply && (
        <button type="button" className={styles.btnSm} onClick={() => setMode('reply')}>
          <Icon name="Reply" size={15} />
          Reply
        </button>
      )}
      {reported && <span className={styles.revStatus}><Icon name="Clock" size={13} />Reported · Talentmon is checking it</span>}
      {kept && <span className={styles.revStatus}><Icon name="ShieldCheck" size={13} />Checked by Talentmon · no rule broken</span>}
      {!review.reportStatus && (
        <button type="button" className={styles.revReportBtn} onClick={() => setMode('report')}>
          <Icon name="Flag" size={13} />
          Report
        </button>
      )}
    </div>
  );
};

// One candidate review — the same card candidates see on the public company
// page; on the Reputation tab (`onChange` set) also Reply and Report.
const ReviewCard = ({ review, companyName, onChange }) => {
  return (
    <div className={styles.dRevCard}>
      <div className={styles.dRevTop}>
        <div>
          <div className={styles.dRevRole}>{review?.position || 'Candidate'}</div>
          {(review?.hired || review?.department) && (
            <div className={styles.dRevDept}>
              {review.hired && <span className={styles.dRevHired}>Hired</span>}
              {review.department}
            </div>
          )}
        </div>
        <div className={styles.dRevOverall}>
          <span className={styles.dRevNum}>{(review?.rating ?? 0).toFixed(1)}</span>
          <span className="ppStars sm" aria-label={`${review?.rating ?? 0} out of 5`}><Stars rating={review?.rating ?? 0} /></span>
        </div>
      </div>

      {review?.cats && (
        <div className={styles.dRevCats}>
          {shownCats(review.cats).map((cat) => (
            <div key={cat.key} className={styles.dRevCat}>
              <span className={styles.dRevCatLabel}>{cat.label}</span>
              <span className="ppStars xs" aria-label={`${cat.label}: ${review.cats[cat.key]} out of 5`}>
                <Stars rating={review.cats[cat.key] ?? 0} />
              </span>
            </div>
          ))}
        </div>
      )}

      {review?.comment && <p className={styles.dRevText}>{review.comment}</p>}

      {typeof review?.minWageRespected === 'boolean' && (
        <div className={`${styles.dRevWage} ${review.minWageRespected ? styles.ok : styles.bad}`}>
          {review.minWageRespected ? '✓ Salary minimum from profile: honored' : '✗ Salary minimum from profile: not honored'}
        </div>
      )}

      <div className={styles.dRevFoot}>
        <div className={styles.dRevDate}>
          {review?.reviewDate}
          {review?.updatedDate && ` · Updated ${review.updatedDate}`}
        </div>
        {review?.recommend === true && (
          <span className={`${styles.dRevRec} ${styles.yes}`}><Icon name="ThumbsUp" size={13} />Recommend</span>
        )}
        {review?.recommend === false && (
          <span className={`${styles.dRevRec} ${styles.no}`}><Icon name="ThumbsDown" size={13} />Don&apos;t recommend</span>
        )}
      </div>

      {review?.reply && (
        <div className={styles.dRevReply}>
          <div className={styles.dRevReplyHead}>Reply from {companyName || 'the company'}<span>{review.reply.date}</span></div>
          <p>{review.reply.text}</p>
        </div>
      )}
      {review?.rejoinder && (
        <div className={`${styles.dRevReply} ${styles.own}`}>
          <div className={styles.dRevReplyHead}>The candidate’s answer<span>{review.rejoinder.date}</span></div>
          <p>{review.rejoinder.text}</p>
        </div>
      )}

      {onChange && <ReviewActions review={review} companyName={companyName} onChange={onChange} />}
    </div>
  );
};

export default ReviewCard;
