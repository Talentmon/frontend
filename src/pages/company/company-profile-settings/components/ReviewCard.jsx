import { useState } from 'react';
import Icon from 'components/AppIcon';
import AutoTextarea from 'components/ui/AutoTextarea';
import ContentSwap from 'components/ui/ContentSwap';
import Unfold from 'components/ui/Unfold';
import { cn } from 'utils/cn';
import { REPLY_REPORT_REASONS, REPORT_REASONS } from 'utils/reviewRules';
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
import { replyToReview, reportAnswer, reportReview } from '../companyApi';
import styles from '../styles/company.module.scss';
import ReportPanel from './ReportPanel';

const REPLY_MAX = 1500;

const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

// Under a rating: Reply (once, public, signed as the company, final) and
// Report (a rating that breaks a rule). Either one opens in place of the
// card's footer, per the 2026-12-14 "CompanyReputation" design; so does the
// report of the candidate's answer, whose button is on the answer itself.
const ReviewActions = ({ review, companyName, onChange, mode, setMode }) => { // mode: null, 'reply', 'report' or 'reportAnswer'
  const [text, setText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Cancel throws away what was typed or picked.
  const close = () => {
    setMode(null);
    setText('');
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
                : review.replyRemoved
                  ? 'This is your one new reply. It’s final once published, and if it breaks a rule too, you can’t write another one.'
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
      <ReportPanel
        title="Report this rating"
        reasons={REPORT_REASONS}
        placeholder="E.g. which part names a person."
        note="We check the text against the review rules, not who is right. A rating you disagree with stays up, but you can reply to it."
        error={errorText}
        onSend={async (reason, details) => onChange(await reportReview(review.id, reason, details))}
        onClose={close}
      />
    );
  }

  if (mode === 'reportAnswer') {
    return (
      <ReportPanel
        title="Report the candidate’s answer"
        reasons={REPLY_REPORT_REASONS}
        placeholder="E.g. which part names a person."
        note="We check the text against the review rules, not who is right. An answer you disagree with stays up."
        error={errorText}
        onSend={async (reason, details) => onChange(await reportAnswer(review.id, reason, details))}
        onClose={close}
      />
    );
  }

  return (
    <footer className={styles.rcFoot}>
      {review.canReply && (
        <button type="button" className={styles.rcReplyBtn} onClick={() => setMode('reply')}>
          <ReplyIcon />
          {review.replyRemoved ? 'Write a new reply' : 'Reply'}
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
  const [mode, setMode] = useState(null); // what is open in the footer's place
  const cats = review.cats ? shownCats(review.cats) : [];
  const { replyRemoved, answerReportStatus } = review;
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

        {/* What the company just replied slides in. */}
        <Unfold when={!!review.reply} className={styles.rcThread}>
          {replyRemoved && (
            <div className={cn(styles.rcReply, styles.rcReplyGone)}>
              <div className={styles.rcReplyHead}>
                <span className={styles.rcReplyWho}><FlagIcon />Talentmon removed your reply</span>
                <span className={styles.rcReplyRule}>Rule broken: {replyRemoved.label.toLowerCase()}</span>
              </div>
              <p className={styles.rcReplyText}>{replyRemoved.text}</p>
              <p className={styles.rcReplyNext}>
                {replyRemoved.final
                  ? 'It was your second one, so you can’t reply to this rating again unless the candidate updates it.'
                  : 'Only you can see it now. You can write one new reply.'}
              </p>
            </div>
          )}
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
              {onChange && (
                <div className={styles.rcAnswerFoot}>
                  {answerReportStatus === 'OPEN' && <span className={styles.rcStatus}><ClockIcon />Reported · Talentmon is checking it</span>}
                  {answerReportStatus === 'KEPT' && <span className={styles.rcStatus}><Icon name="ShieldCheck" size={13} />Checked by Talentmon · no rule broken</span>}
                  {!answerReportStatus && (
                    <button type="button" className={styles.rcReportBtn} aria-label="Report the candidate’s answer" onClick={() => setMode('reportAnswer')}>
                      <FlagIcon />
                      Report
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </Unfold>
      </div>

      {onChange && (
        <ContentSwap id={mode}>
          <ReviewActions review={review} companyName={companyName} onChange={onChange} mode={mode} setMode={setMode} />
        </ContentSwap>
      )}
    </article>
  );
};

export default ReviewCard;
