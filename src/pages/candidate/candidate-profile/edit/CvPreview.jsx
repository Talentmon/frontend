import { formatLocation } from 'utils/countries';
import { initials, DEFAULT_PHONE_CODE } from './data';
import { CvHeader, CvSheet, contactGroups, unlockText } from '../cv/CvParts';
import CvSections from '../cv/CvSections';

/**
 * The CV being edited, as it reads (the one My CV and the company's drawer show):
 * "self" in full, "company" as a company sees it before the unlock.
 * `card` gives it the paper (the saved view); the live preview sits in its own frame.
 */
const CvPreview = ({ state, mode = 'self', card = false, className }) => {
  const { basics: b, sections } = state;
  const anonymous = mode !== 'self';

  return (
    <CvSheet card={card} className={className}>
      <CvHeader
        anonymous={anonymous}
        // A photo hidden from the CV leaves the initials.
        photo={b.photoHidden ? null : b.photo}
        initials={initials(b.name)}
        name={b.name}
        role={b.role}
        years={b.years}
        location={formatLocation(b.location, b.country)}
        contacts={contactGroups({
          email: b.email,
          phone: b.phone ? [b.phoneCode || DEFAULT_PHONE_CODE, b.phone].join(' ') : '',
          linkedin: b.linkedin,
          links: b.links,
        })}
        lockText={unlockText(1)}
      />
      <CvSections sections={sections} anonymous={anonymous} />
    </CvSheet>
  );
};

export default CvPreview;
