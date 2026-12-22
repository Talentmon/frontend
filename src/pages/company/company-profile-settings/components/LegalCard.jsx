import Icon from 'components/AppIcon';
import { LEGAL_SUMMARIES } from 'pages/landing/legal/legalSummaries';
import SectionHead from './SectionHead';
import styles from '../styles/company.module.scss';
import s from './legalCard.module.scss';

/**
 * The legal pages as a Settings card (user, 2026-12-22): candidates at the end of
 * Privacy & visibility, companies at the end of Account settings. Each row opens
 * its page in a new tab. `docs`: keys of LEGAL_SUMMARIES.
 */
const LegalCard = ({ docs, title, subtitle }) => (
  <div className={styles.card}>
    <SectionHead icon="Scale" title={title} subtitle={subtitle} />
    <ul className={s.list}>
      {docs.map((key) => {
        const doc = LEGAL_SUMMARIES[key];
        return (
          <li key={key} className={s.row}>
            <a className={s.link} href={doc.href} target="_blank" rel="noopener noreferrer">
              <span className={s.icon}><Icon name={doc.icon} size={17} /></span>
              <span className={s.name}>
                {doc.title}
                <span className={s.sub}>{doc.short}</span>
              </span>
              <Icon name="ArrowUpRight" size={18} />
            </a>
          </li>
        );
      })}
    </ul>
  </div>
);

export default LegalCard;
