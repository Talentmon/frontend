import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import Icon from 'components/AppIcon';
import { LEGAL_SUMMARIES } from 'pages/landing/legal/legalSummaries';
import styles from './styles/help.module.scss';

// The building blocks of the Help guides: the company one (/help) and the
// candidate one (/candidate-help) share them and the same look.

// Pixel size of each screenshot (public/help and public/candidate-help). The browser reserves
// the space before a lazy image loads, so nothing shifts while you read or jump from "On this
// page" (without it, images loading during the jump pushed the target down and it stopped
// short). scripts/help-screenshots.mjs prints these: update them when a screenshot is replaced.
const SHOT_SIZE = {
  '/help/bookmarks-notes.webp': [660, 1341],
  '/help/bookmarks-overview.webp': [2160, 1350],
  '/help/bookmarks-select.webp': [2160, 1350],
  '/help/credits-alert.webp': [1704, 939],
  '/help/credits-packages.webp': [1752, 910],
  '/help/credits-payment-methods.webp': [1704, 1098],
  '/help/filter-settings-match.webp': [1278, 1262],
  '/help/profile-required.webp': [1752, 1522],
  '/help/purchased-card.webp': [660, 1860],
  '/help/purchased-feedback.webp': [840, 1103],
  '/help/purchased-overview.webp': [2160, 1350],
  '/help/reputation.webp': [1278, 2016],
  '/help/search-card.webp': [660, 699],
  '/help/search-match.webp': [2160, 1350],
  '/help/search-overview.webp': [2160, 1350],
  '/help/search-preview.webp': [2160, 1350],
  '/help/team.webp': [1278, 1055],
  '/help/unlock-modal.webp': [690, 878],
};

/** Registers the candidate guide's sizes (candidate-help/shotSizes.js) beside the company ones. */
export const addShotSizes = (sizes) => Object.assign(SHOT_SIZE, sizes);

export const scrollToSection = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export const SectionHead = ({ num, eyebrow, title, subtitle, icon }) => (
  <header className={styles.secHead}>
    <span className={styles.secNum}>{num}</span>
    <div className={styles.secText}>
      <span className={styles.secEyebrow}>
        <Icon name={icon} size={13} />
        {eyebrow}
      </span>
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  </header>
);

// A shot of a modal is cut out with see-through corners (the screenshot script's cutOut).
// Its frame takes the same corners: `radius` is the corner in the shot's own pixels, turned
// into percentages so it shrinks and grows with the picture (on the page and in the lightbox).
const cornerStyle = (src, radius) => {
  const [w, h] = SHOT_SIZE[src] || [];
  if (!radius || !w) return undefined;
  return { borderRadius: `${(radius / w) * 100}% / ${(radius / h) * 100}%`, background: 'transparent' };
};

export const Figure = ({ src, alt, caption, onZoom, narrow = false, radius }) => (
  <figure className={`${styles.figure} ${narrow ? styles.figureNarrow : ''}`}>
    <button
      type="button"
      className={styles.shot}
      style={cornerStyle(src, radius)}
      onClick={() => onZoom({ src, alt, radius })}
      aria-label={`Enlarge: ${alt}`}
    >
      <img src={src} alt={alt} loading="lazy" width={SHOT_SIZE[src]?.[0]} height={SHOT_SIZE[src]?.[1]} />
      <span className={styles.zoomHint}><Icon name="ZoomIn" size={15} /></span>
    </button>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);

export const Callout = ({ tone = 'tip', icon, title, children }) => (
  <div className={`${styles.callout} ${styles[tone]}`}>
    <span className={styles.calloutIcon}><Icon name={icon} size={17} /></span>
    <div>
      <b>{title}</b>
      <div className={styles.calloutText}>{children}</div>
    </div>
  </div>
);

export const Steps = ({ items }) => (
  <ol className={styles.steps}>
    {items.map((item, index) => (
      <li key={index}>
        <span className={styles.stepNum}>{index + 1}</span>
        <span>{item}</span>
      </li>
    ))}
  </ol>
);

// Icon + bold name + explanation; used for "what's on the card" style lists.
export const Points = ({ items, columns = 1 }) => (
  <ul className={`${styles.points} ${columns === 2 ? styles.points2 : ''}`}>
    {items.map((item) => (
      <li key={item.title}>
        <span className={styles.pointIcon}><Icon name={item.icon} size={16} /></span>
        <span>
          <b>{item.title}</b>
          <span className={styles.pointText}>{item.text}</span>
        </span>
      </li>
    ))}
  </ul>
);

export const Path = ({ children }) => (
  <span className={styles.path}>
    <Icon name="MousePointerClick" size={14} />
    {children}
  </span>
);

/**
 * The guide's page behaviour: which section is in the reading band (for "On this page"),
 * deep links like /help#credits, and the screenshot lightbox (Escape closes it).
 */
export const useHelpPage = (sections) => {
  const location = useLocation();
  const [activeId, setActiveId] = useState(sections[0].id);
  const [zoomed, setZoomed] = useState(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -60% 0px' }
    );
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    const id = location.hash?.slice(1);
    if (id) setTimeout(() => scrollToSection(id), 100);
  }, [location.hash]);

  useEffect(() => {
    if (!zoomed) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setZoomed(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [zoomed]);

  return { activeId, zoomed, setZoomed };
};

export const Lightbox = ({ zoomed, onClose }) => (zoomed ? (
  <div className={styles.lightbox} onClick={onClose} role="dialog" aria-modal="true" aria-label={zoomed.alt}>
    <img src={zoomed.src} alt={zoomed.alt} style={cornerStyle(zoomed.src, zoomed.radius)} onClick={(e) => e.stopPropagation()} />
    <button type="button" className={styles.lightboxClose} onClick={onClose} aria-label="Close">
      <Icon name="X" size={20} />
    </button>
  </div>
) : null);

/** "On this page": the numbered sections, the one being read highlighted. */
export const Toc = ({ sections, activeId, children }) => (
  <aside className={styles.toc}>
    <div className={styles.tocTitle}>On this page</div>
    <ul>
      {sections.map((section, index) => (
        <li key={section.id}>
          <button
            type="button"
            className={activeId === section.id ? styles.tocOn : ''}
            onClick={() => scrollToSection(section.id)}
          >
            <span className={styles.tocNum}>{index + 1}</span>
            {section.label}
          </button>
        </li>
      ))}
    </ul>
    {children}
  </aside>
);

/** The legal pages as cards (the guides' "Terms and …" section); each opens in a new tab. `docs`: keys of LEGAL_SUMMARIES. */
export const LegalCards = ({ docs }) => (
  <div className={styles.legalGrid}>
    {docs.map((key) => {
      const doc = LEGAL_SUMMARIES[key];
      return (
        <a key={key} className={styles.legalCard} href={doc.href} target="_blank" rel="noopener noreferrer">
          <span className={styles.legalIcon}><Icon name={doc.icon} size={20} /></span>
          <span className={styles.legalText}>
            <b>{doc.title}</b>
            <span>{doc.text}</span>
          </span>
          <Icon name="ArrowUpRight" size={18} className={styles.legalArrow} />
        </a>
      );
    })}
  </div>
);
