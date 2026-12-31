import { memo } from 'react';
import { formatLocation } from 'utils/countries';
import { initials, DEFAULT_PHONE_CODE } from './data';
import { CvHeader, CvSheet, contactGroups, unlockText } from '../cv/CvParts';
import CvSections from '../cv/CvSections';

/**
 * The CV being edited, as it reads (the one My CV and the company's drawer show):
 * "self" in full, "company" as a company sees it before the unlock.
 * `fit`, `labelSize`, `valueSize`, `card` and `pad` as CvSheet's: the saved view is a card as
 * wide as My CV (794, `fit` 788), the live preview 712 inside its own frame. The text in both is at
 * the old editor's sizes (`compact`), the contacts too (13.12px text, 35px tall).
 */
const CvPreview = ({ state, mode = 'self', fit, labelSize, valueSize, card = false, pad = false }) => {
  const { basics: b, sections } = state;
  const anonymous = mode !== 'self';

  return (
    <CvSheet
      fit={fit}
      labelSize={labelSize}
      valueSize={valueSize}
      contactSize={13.12}
      contactHeight={35}
      compact
      card={card}
      pad={pad}
    >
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
