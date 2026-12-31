import { memo } from 'react';
import { formatLocation } from 'utils/countries';
import { initials, DEFAULT_PHONE_CODE } from './data';
import { CvHeader, CvSheet, contactGroups, unlockText } from '../cv/CvParts';
import CvSections from '../cv/CvSections';

/**
 * The CV being edited, as it reads (the one My CV and the company's drawer show):
 * "self" in full, "company" as a company sees it before the unlock.
 * `card`, `pad` and `scale` as CvSheet's: the saved view is a card, the same as My CV; the live
 * preview is My CV made smaller (`scale`), inside its own frame.
 */
const CvPreview = ({ state, mode = 'self', scale, card = false, pad = false }) => {
  const { basics: b, sections } = state;
  const anonymous = mode !== 'self';

  return (
    <CvSheet fit={788} scale={scale} card={card} pad={pad}>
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

// Only when the CV itself changes: opening a card or an entry's form doesn't redraw it, so the slide stays smooth.
export default memo(CvPreview);
