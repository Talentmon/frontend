import { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import styles from '../styles/purchased.module.scss';

// How long a copy button shows its check mark.
const COPIED_MS = 1600;

const withoutHttp = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

const Row = ({ icon, label, value, href, external = false, action }) => (
  <li className={styles.contactRow}>
    <span className={styles.contactIcon} aria-hidden="true"><Icon name={icon} size={18} /></span>
    <div className={styles.contactText}>
      <span className={styles.contactLabel}>{label}</span>
      {!value && <span className={`${styles.contactValue} ${styles.contactMissing}`}>Not provided</span>}
      {value && !href && <span className={styles.contactValue}>{value}</span>}
      {value && href && (
        <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={styles.contactValue}>{value}</a>
      )}
    </div>
    {value && action}
  </li>
);

/**
 * The unlocked card's contact details: email, phone and LinkedIn, each a link with a button to copy or open it.
 * `textOnly`: just written out, for the made-up candidate on Search.
 */
const ContactDetails = ({ id, email, phone, linkedin, textOnly = false }) => {
  const [copied, setCopied] = useState(null);
  const copiedTimer = useRef(null);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const handleCopy = (key, text) => {
    navigator.clipboard?.writeText(text)?.catch(() => {});
    setCopied(key);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };

  const copyButton = (key, text, label) => !textOnly && (
    <button
      type="button"
      className={`${styles.contactAction} ${copied === key ? styles.copied : ''}`}
      onClick={() => handleCopy(key, text)}
      aria-label={copied === key ? `${label} copied` : `Copy ${label.toLowerCase()}`}
    >
      <Icon name={copied === key ? 'Check' : 'Copy'} size={18} />
    </button>
  );

  const link = (href) => (textOnly ? undefined : href);

  return (
    <section className={styles.contact} aria-labelledby={id}>
      <h3 id={id} className={styles.contactTitle}>Contact</h3>
      <ul className={styles.contactList}>
        <Row icon="Mail" label="Email" value={email} href={link(`mailto:${email}`)} action={copyButton('email', email, 'Email')} />
        <Row icon="Phone" label="Phone" value={phone} href={link(`tel:${phone?.replace(/[^\d+]/g, '')}`)} action={copyButton('phone', phone, 'Phone number')} />
        <Row
          icon="Linkedin"
          label="LinkedIn"
          value={linkedin && withoutHttp(linkedin)}
          href={link(linkedin)}
          external
          action={!textOnly && (
            <a
              href={linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.contactAction}
              aria-label="Open LinkedIn profile in a new tab"
            >
              <Icon name="ExternalLink" size={18} />
            </a>
          )}
        />
      </ul>
    </section>
  );
};

export default ContactDetails;
