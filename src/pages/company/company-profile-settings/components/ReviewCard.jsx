import { useId, useState } from 'react';
import Icon from 'components/AppIcon';
import AutoTextarea from 'components/ui/AutoTextarea';
import { cn } from 'utils/cn';
import { shownCats } from '../../../candidate/company-details/PublicReviewCard';
import RatingStars from '../../../candidate/my-ratings/components/RatingStars';
import {
  BuildingIcon,
  ClockIcon,
  FlagIcon,
  GlobeIcon,
  HonoredIcon,
  InfoIcon,
  NotHonoredIcon,
  PersonIcon,
  ReplyIcon,
  SendIcon,
  ThumbDownIcon,
  ThumbUpIcon,
} from '../../../candidate/company-details/components/icons';
import { REPORT_REASONS, replyToReview, reportReview } from '../companyApi';
import styles from '../styles/company.module.scss';

const REPLY_MAX = 1500;
const DETAILS_MAX = 500;

const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

// Under a rating: Reply (once, public, signed as the company, final) and
// Report (a rating that breaks a rule). Either one opens in place of the
// card's footer, per the 2026-12-14 "CompanyReputation" design.
const ReviewActions = ({ review, companyName, onChange }) => {
  const [mode, setMode] = useState(null); // 'reply' | 'report'
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const uid = useId();

  // Cancel throws away what was typed or picked.
  const close = () => {
    setMode(null);
    setText('');
    setReason('');
    setDetails('');
    setConfirming(false);
    setError('');
  };

  const run = async (action, fallback) => {
    setBusy(true);
    setError('');
    try {
      onChange(await action());
      close();
    } catch (err) {
      setError(errorText(err, fallback));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  const name = companyName || 'your company';

  if (mode === 'reply') {
    return (
      <div className={cn(styles.rcPanel, styles.rcPanelReply)}>
        <div className={styles.rcPanelHead}>
          <span className={styles.rcAs}>
            <span className={styles.rcAsLogo} aria-hidden="true">{(companyName || 'C').trim().charAt(0).toUpperCase()}</span>
            Reply as {name}
          </span>
          <span className={styles.rcPublic}><GlobeIcon size={13} />Public</span>
        </div>
        <div className={styles.rcField}>
          <AutoTextarea
            className={styles.rcTextarea}
            aria-label="Your reply"
            value={text}
            maxLength={REPLY_MAX}
            onChange={(e) => { setText(e.target.value); setConfirming(false); }}
            placeholder="Thank the candidate, explain what happened, or say what you changed."
            disabled={busy}
          />
        </div>
        {error && <p className={styles.rcError} role="alert">{error}</p>}
        <div className={styles.rcPanelFoot}>
          <span className={cn(styles.rcNote, confirming && styles.rcNoteAsk)} aria-live="polite">
            <InfoIcon />
            <span>
              {confirming
                ? 'Are you sure you want to publish this reply?'
                : 'Each rating gets one reply from you. It’s final once published, and the candidate can respond to it once.'}
            </span>
          </span>
          <div className={styles.rcBtns}>
            <button type="button" className={styles.btnSm} onClick={close} disabled={busy}>Cancel</button>
            {confirming ? (
              <button
                type="button"
                className={cn(styles.btnGold, styles.rcGold)}
                onClick={() => run(() => replyToReview(review.id, text.trim()), 'Could not send your reply — please try again.')}
                disabled={busy}
              >
                <SendIcon />
                {busy ? 'Publishing…' : 'Yes, publish reply'}
              </button>
            ) : (
              <button type="button" className={cn(styles.btnGold, styles.rcGold)} onClick={() => setConfirming(true)} disabled={!text.trim()}>
                <SendIcon />
                Publish reply
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'report') {
    return (
      <div className={cn(styles.rcPanel, styles.rcPanelReport)}>
        <div className={styles.rcReportHead}>
          <span className={styles.rcReportIcon} aria-hidden="true"><FlagIcon /></span>
          <div className={styles.rcReportTitles}>
            <span className={styles.rcReportTitle}>Report this rating</span>
            <span className={styles.rcReportSub} id={`${uid}-rule`}>Which rule does it break?</span>
          </div>
        </div>
        <div className={styles.rcOpts} role="radiogroup" aria-labelledby={`${uid}-rule`}>
          {REPORT_REASONS.map((r) => (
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
            placeholder="E.g. which part names a person."
            disabled={busy}
          />
        </label>
        {error && <p className={styles.rcError} role="alert">{error}</p>}
        <div className={styles.rcPanelFoot}>
          <span className={cn(styles.rcNote, styles.rcNoteWide)}>
            <InfoIcon />
            <span>We check the text against the review rules, not who is right. A rating you disagree with stays up, but you can reply to it.</span>
          </span>
          <div className={styles.rcBtns}>
            <button type="button" className={styles.btnSm} onClick={close} disabled={busy}>Cancel</button>
            <button
              type="button"
              className={styles.rcSendReport}
              onClick={() => run(() => reportReview(review.id, reason, details.trim()), 'Could not send your report — please try again.')}
              disabled={!reason || busy}
            >
              <FlagIcon width={2.1} />
              {busy ? 'Sending…' : 'Send report'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <footer className={styles.rcFoot}>
      {review.canReply && (
        <button type="button" className={styles.rcReplyBtn} onClick={() => setMode('reply')}>
          <ReplyIcon />
          Reply
        </button>
      )}
      {review.reportStatus === 'OPEN' && (
        <span className={styles.rcStatus}><ClockIcon />Reported · Talentmon is checking it</span>
      )}
      {review.reportStatus === 'KEPT' && (
        <span className={styles.rcStatus}><Icon name="ShieldCheck" size={13} />Checked by Talentmon · no rule broken</span>
      )}
      {!review.reportStatus && (
        <button type="button" className={styles.rcReportBtn} onClick={() => setMode('report')}>
          <FlagIcon />
          Report
        </button>
      )}
    </footer>
  );
};

// One candidate rating on Settings → Reputation: who wrote it (anonymous),
// the stars, the salary and recommend pills, the company's reply and the
// candidate's answer when there are any, then Reply / Report.
const ReviewCard = ({ review, companyName, onChange }) => {
  const cats = review.cats ? shownCats(review.cats) : [];
  return (
    <article className={styles.rcCard}>
      <div className={styles.rcMain}>
        <header className={styles.rcHead}>
          <div className={styles.rcWho}>
            <span className={styles.rcAvatar} aria-hidden="true"><PersonIcon /></span>
            <div className={styles.rcWhoText}>
              <div className={styles.rcRoleRow}>
                <h3 className={styles.rcRole}>{review.position || 'Candidate'}</h3>
                {review.hired && <span className={styles.rcHired}>Hired</span>}
              </div>
              <span className={styles.rcSub}>
                {review.department && `${review.department} · `}
                <span className={styles.rcDate}>{review.reviewDate}</span>
                {review.updatedDate && <> · Updated <span className={styles.rcDate}>{review.updatedDate}</span></>}
              </span>
            </div>
          </div>
          <div className={styles.rcScore}>
            <span className={styles.rcScoreNum}>{(review.rating ?? 0).toFixed(1)}</span>
            <RatingStars value={review.rating ?? 0} size={13} />
          </div>
        </header>

        {cats.length > 0 && (
          <div className={styles.rcCats} style={{ '--cols': cats.length }}>
            {cats.map((cat) => (
              <div key={cat.key} className={styles.rcCat}>
                <span className={styles.rcCatLabel}>{cat.label}</span>
                <RatingStars value={review.cats[cat.key] ?? 0} size={12} />
              </div>
            ))}
          </div>
        )}

        {review.comment && <p className={styles.rcText}>{review.comment}</p>}

        {(typeof review.minWageRespected === 'boolean' || typeof review.recommend === 'boolean') && (
          <div className={styles.rcPills}>
            {typeof review.minWageRespected === 'boolean' && (
              <span className={cn(styles.rcWage, !review.minWageRespected && styles.rcWageBad)}>
                {review.minWageRespected ? <HonoredIcon size={15} /> : <NotHonoredIcon size={15} />}
                {review.minWageRespected ? 'Salary minimum honored' : 'Salary minimum not honored'}
              </span>
            )}
            {review.recommend === true && (
              <span className={styles.rcRec}><ThumbUpIcon size={13} />Recommend</span>
            )}
            {review.recommend === false && (
              <span className={cn(styles.rcRec, styles.rcRecNo)}><ThumbDownIcon />Don’t recommend</span>
            )}
          </div>
        )}

        {(review.reply || review.rejoinder) && (
          <div className={styles.rcThread}>
            {review.reply && (
              <div className={styles.rcReply}>
                <div className={styles.rcReplyHead}>
                  <span className={styles.rcReplyWho}><BuildingIcon size={14} width={2} />Reply from {companyName || 'your company'}</span>
                  <span className={styles.rcReplyDate}>{review.reply.date}</span>
                </div>
                <p className={styles.rcReplyText}>{review.reply.text}</p>
              </div>
            )}
            {review.rejoinder && (
              <div className={cn(styles.rcReply, styles.rcAnswer)}>
                <div className={styles.rcReplyHead}>
                  <span className={styles.rcReplyWho}><PersonIcon size={14} width={2} />Candidate’s answer</span>
                  <span className={styles.rcReplyDate}>{review.rejoinder.date}</span>
                </div>
                <p className={styles.rcReplyText}>{review.rejoinder.text}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {onChange && <ReviewActions review={review} companyName={companyName} onChange={onChange} />}
    </article>
  );
};

export default ReviewCard;
