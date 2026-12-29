import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { BoneLines } from 'components/ui/Skeleton';
import TextareaField from 'components/ui/TextareaField';
import { relativeTime } from 'utils/formatDate';
import { cn } from 'utils/cn';
import { errorMessage } from 'pages/company/suggestions/suggestionsApi';
import {
  MESSAGE_MAX,
  MESSAGE_MIN,
  REQUEST_STATUSES,
  REQUEST_TYPE_BY_VALUE,
  listMyRequests,
  sendRequest,
  typesFor,
} from './supportApi';
import styles from './styles/support.module.scss';

// One request with its number, status and the team's one reply. The bell links here:
// /candidate-help#request-<number> (companies: /help#request-<number>). On a company team,
// `sentBy` names who sent it.
const RequestCard = ({ request, highlighted }) => {
  const type = REQUEST_TYPE_BY_VALUE[request.type] || REQUEST_TYPE_BY_VALUE.OTHER;
  const status = REQUEST_STATUSES[request.status] || REQUEST_STATUSES.OPEN;
  return (
    <article id={`request-${request.number}`} className={`${styles.request} ${highlighted ? styles.requestFlash : ''}`}>
      <div className={styles.requestTop}>
        <span className={styles.requestNo}>Request #{request.number}</span>
        <span className={styles.requestType}>
          <Icon name={type.icon} size={13} />
          {type.short}
        </span>
        <span className={`${styles.requestStatus} ${styles[status.tone]}`}>{status.label}</span>
        <span className={styles.requestTime}>
          {request.sentBy && <>{request.sentBy} · </>}
          {relativeTime(request.createdAt)}
        </span>
      </div>
      <p className={styles.requestText}>{request.message}</p>

      {request.reply && (
        <div className={styles.reply}>
          <span className={styles.replyMark}>
            <img src="/assets/images/talentmon.png" alt="" />
          </span>
          <div>
            <div className={styles.replyHead}>
              <b>Talentmon team</b>
              {request.repliedAt && <span>{relativeTime(request.repliedAt)}</span>}
            </div>
            <p>{request.reply}</p>
          </div>
        </div>
      )}
      {request.status === 'CLOSED' && (
        <p className={styles.requestNote}>
          <Icon name="CircleCheck" size={13} />
          Closed by our team without a reply. If it still needs an answer, send a new request.
        </p>
      )}
    </article>
  );
};

/**
 * Help → Contact support: pick what it's about, write, send. Our team answers once,
 * here and in the bell. Below the form: the sender's own requests, newest first
 * (a company's: the whole team's). `side`: CANDIDATE or COMPANY (adds Billing).
 * Both guides wear the CandHelp3 / CoHelp4 mockups' look (styles.guide).
 */
const ContactSupport = ({ side = 'CANDIDATE' }) => {
  const location = useLocation();
  const types = typesFor(side);
  const isCompany = side === 'COMPANY';
  const [type, setType] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sent, setSent] = useState(false);
  const [requests, setRequests] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [highlight, setHighlight] = useState(null);
  const sentTimer = useRef(null);

  useEffect(() => {
    listMyRequests()
      .then(setRequests)
      .catch(() => setLoadError('Could not load your requests — please refresh the page.'));
    return () => clearTimeout(sentTimer.current);
  }, []);

  // From the bell: /candidate-help#request-<number> scrolls to that request and flashes it.
  useEffect(() => {
    const hash = location.hash?.slice(1);
    if (!hash?.startsWith('request-') || !requests) return undefined;
    const number = Number(hash.slice('request-'.length));
    if (!requests.some((r) => r.number === number)) return undefined;
    setHighlight(number);
    const scroll = setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); // once the list is all there (ContentSwap)
    const unflash = setTimeout(() => setHighlight(null), 2600);
    return () => { clearTimeout(scroll); clearTimeout(unflash); };
  }, [location.hash, requests]);

  const trimmed = message.trim().length;
  const tooLong = message.length > MESSAGE_MAX;
  const canSend = !!type && trimmed >= MESSAGE_MIN && !tooLong && !sending;
  let hint = '';
  if (trimmed && !canSend && !sending) {
    if (!type) hint = 'Pick what it’s about';
    else if (trimmed < MESSAGE_MIN) hint = 'Add a few more words';
    else if (tooLong) hint = 'Too long, shorten it a little';
  }

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    setSendError('');
    setSent(false);
    try {
      const created = await sendRequest({ type, message: message.trim() });
      setRequests((list) => [created, ...(list || [])]);
      setType(null);
      setMessage('');
      setSent(true);
      setHighlight(created.number);
      clearTimeout(sentTimer.current);
      sentTimer.current = setTimeout(() => { setSent(false); setHighlight(null); }, 3200);
    } catch (err) {
      setSendError(errorMessage(err, 'Could not send your request — please try again.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={cn(styles.wrap, styles.guide)}>
      <div className={styles.form}>
        <div role="group" aria-labelledby="support-type-label">
          <span id="support-type-label" className={styles.question}>What is it about?</span>
          <div className={styles.types}>
            {types.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={type === t.value}
                className={styles.typeChip}
                disabled={sending}
                onClick={() => { setType(type === t.value ? null : t.value); if (sendError) setSendError(''); }}
              >
                <Icon name={t.icon} size={15} />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="support-message" className={styles.question}>Your message</label>
          {/* Not strict: a pasted text over the limit stays, the count turns red and the hint says why. */}
          <TextareaField
            id="support-message"
            value={message}
            onChange={(e) => { setMessage(e.target.value); if (sendError) setSendError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }}
            limit={MESSAGE_MAX}
            strict={false}
            placeholder="Tell us what happened or what you'd like to know. For a problem: where you were and what you clicked."
            disabled={sending}
          />
        </div>

        <div className={styles.foot}>
          <p className={styles.footNote}>
            <Icon name="BellRing" size={15} />
            {isCompany
              ? 'Our team answers here, and your team’s bell tells you when.'
              : 'Our team answers here, and your bell tells you when.'}
          </p>
          {sendError && <span role="alert" className={styles.footError}>{sendError}</span>}
          {!sendError && hint && <span className={styles.footHint}>{hint}</span>}
          {sent && (
            <span role="status" className={styles.footOk}>
              <Icon name="Check" size={14} strokeWidth={2.6} />
              Sent, thank you
            </span>
          )}
          <button type="button" className={styles.sendBtn} onClick={send} disabled={!canSend} title="Ctrl + Enter">
            <Icon name="Send" size={16} />
            {sending ? 'Sending…' : 'Send request'}
          </button>
        </div>
      </div>

      <div className={styles.requests}>
        <div className={styles.requestsHead}>
          <h3>Your requests</h3>
          {requests?.length > 0 && <span>{requests.length}</span>}
        </div>
        <ContentSwap
          id={loadError ? 'failed' : 'requests'}
          className={styles.requestList}
          fallback={(
            <Skeleton part label="Loading your requests…" className={styles.request}>
              <BoneLines widths={['34%', '82%']} gap={20} />
            </Skeleton>
          )}
        >
        {(loadError || requests) && (
        <>
        {loadError && <p className={styles.footError}>{loadError}</p>}
        {requests?.length === 0 && (
          <p className={styles.empty}>
            <span className={styles.emptyIcon}><Icon name="Inbox" size={16} strokeWidth={1.9} /></span>
            {isCompany
              ? 'Nothing sent yet. Your team’s requests and our answers show up here.'
              : 'Nothing sent yet. Your requests and our answers show up here.'}
          </p>
        )}
        {requests?.map((r) => <RequestCard key={r.id} request={r} highlighted={highlight === r.number} />)}
        </>
        )}
        </ContentSwap>
      </div>
    </div>
  );
};

export default ContactSupport;
