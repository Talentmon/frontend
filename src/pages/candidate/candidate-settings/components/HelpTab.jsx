import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import s from '../styles/settings.module.scss';

// Terms and Privacy open their pages; the other three have no page for candidates yet.
const LINKS = [
  { label: 'Help center', icon: 'HelpCircle' },
  { label: 'Terms of service', icon: 'ScrollText', to: '/terms-of-service' },
  { label: 'Privacy policy', icon: 'Shield', to: '/privacy-policy' },
  { label: 'Report a problem', icon: 'AlertTriangle' },
  { label: 'Contact support', icon: 'Mail' },
];

const HelpTab = () => (
  <div className={styles.stack}>
    <div className={styles.card}>
      <SectionHead icon="LifeBuoy" title="Help & legal" subtitle="Support, terms of service, and privacy policy." />
      <div className={s.linkList}>
        {LINKS.map((l) => {
          const inner = (
            <>
              <span className={s.listIcon}><Icon name={l.icon} size={17} /></span>
              <span className={s.linkLabel}>{l.label}</span>
              <Icon name="ChevronRight" size={18} />
            </>
          );
          return l.to ? (
            <Link key={l.label} to={l.to} className={s.linkRow}>{inner}</Link>
          ) : (
            <button key={l.label} type="button" className={s.linkRow}>{inner}</button>
          );
        })}
      </div>
    </div>
  </div>
);

export default HelpTab;
