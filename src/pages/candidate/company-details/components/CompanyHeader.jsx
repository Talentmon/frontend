import { cn } from 'utils/cn';
import RatingBox from './RatingBox';
import { BuildingIcon, PinIcon, HomeIcon, BriefcaseIcon, ClockIcon, GlobeIcon, LockIcon } from './icons';
import styles from '../styles/companyDetails.module.scss';

// The top of the company card, per the 2026-12-13 "CandCompanyAbout3" design:
// logo, name, "Hiring now" (or "Your employer"), industry · city · where it hires ·
// work mode · flexible hours, and the rating box. The size is in the numbers band under it.
const HIRES_IN_SHOWN = 2;

/** "Hires in Serbia, Germany +3" */
const hiresIn = (countries) =>
  `Hires in ${countries.slice(0, HIRES_IN_SHOWN).join(', ')}${countries.length > HIRES_IN_SHOWN ? ` +${countries.length - HIRES_IN_SHOWN}` : ''}`;

const CompanyHeader = ({ company, nameAs: Name = 'h1' }) => {
  // Two groups that wrap as wholes: where the company is, and how it works.
  const meta = [
    [
      company.industry && { key: 'industry', icon: <BuildingIcon />, text: company.industry },
      company.location && { key: 'city', icon: <PinIcon />, text: company.location },
      company.hiringCountries.length > 0 && { key: 'hires', icon: <GlobeIcon />, text: hiresIn(company.hiringCountries), title: company.hiringCountries.join(', ') },
    ],
    [
      company.workMode && {
        key: 'mode',
        icon: company.workMode === 'On-site' ? <BriefcaseIcon /> : <HomeIcon />,
        text: company.workMode,
      },
      company.flexibleHours && { key: 'hours', icon: <ClockIcon size={15} width={1.9} />, text: 'Flexible working hours' },
    ],
  ]
    .map((group) => group.filter(Boolean))
    .filter((group) => group.length > 0);

  return (
    <div className={styles.head}>
      <div className={styles.identity}>
        <span className={styles.logo} style={{ background: company.color }} aria-hidden="true">{company.initial}</span>
        <div className={styles.nameBox}>
          <div className={styles.nameRow}>
            <Name className={styles.name}>{company.name}</Name>
            {company.mine ? (
              <span className={cn(styles.chip, styles.mine)} title="Your employer can't see your profile">
                <LockIcon />Your employer
              </span>
            ) : company.hiring ? (
              <span className={styles.hiringNow}>
                <span className={styles.liveDot} aria-hidden="true" />Hiring now
              </span>
            ) : null}
          </div>
          {meta.length > 0 && (
            <div className={styles.meta}>
              {meta.map((group) => (
                <span key={group[0].key} className={styles.metaGroup}>
                  {group.map((m) => (
                    <span key={m.key} className={styles.metaItem} title={m.title}>{m.icon}{m.text}</span>
                  ))}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <RatingBox company={company} />
    </div>
  );
};

export default CompanyHeader;
