import { useMemo, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import { formatLocation } from 'utils/countries';
import { candidateToBasics, sectionsFromBackend } from '../../candidate/candidate-profile/candidateApi';
import { CvHeader, CvSheet, contactGroups } from '../../candidate/candidate-profile/cv/CvParts';
import CvSections from '../../candidate/candidate-profile/cv/CvSections';
import { DEFAULT_PHONE_CODE, initials } from '../../candidate/candidate-profile/edit/data';
import { errorText, openCandidateCv, removePhoto } from '../adminApi';
import { useAdminToast } from '../components/AdminToast';
import { CardHead, Note } from '../components/PageParts';
import RemovePictureDialog from '../components/RemovePictureDialog';

const isHidden = (entry) => entry.visible === false;

/** What the candidate keeps off the CV, in words: "Interests, 1 of 3 in Experience, the photo". */
const hiddenParts = (basics, sections) => [
  ...sections.flatMap((sec) => {
    const entries = sec.entries || [];
    if (sec.hidden) return entries.length || sec.text || sec.data?.mode ? [sec.title] : [];
    const off = entries.filter(isHidden).length;
    return off ? [`${off} of ${entries.length} in ${sec.title}`] : [];
  }),
  ...(basics.photoHidden && basics.photoUrl ? ['the photo'] : []),
];

const allShown = (sections) =>
  sections.map((sec) => ({ ...sec, hidden: false, ...(sec.entries && { entries: sec.entries.map((e) => ({ ...e, visible: true })) }) }));

/**
 * The whole CV with name and contact, as a company reads it after the unlock (the same component as My CV).
 * It is personal data, so it opens on a click, and the backend records who opened it and when. What the
 * candidate hides from the CV stays off it, with a switch to see that too. The photo can be taken off here,
 * where an admin sees it. `onChange`: something was put on record.
 */
const CandidateCv = ({ candidateId, canEdit, onChange }) => {
  const [profile, setProfile] = useState(null);
  const [showHidden, setShowHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(false);
  const toast = useAdminToast();

  const cv = useMemo(() => {
    if (!profile) return null;
    const basics = candidateToBasics(profile, profile.email);
    const sections = sectionsFromBackend(profile);
    return { basics, sections, hidden: hiddenParts(basics, sections) };
  }, [profile]);

  const open = async () => {
    setBusy(true);
    setError('');
    try {
      setProfile(await openCandidateCv(candidateId));
      onChange();
    } catch (err) {
      setError(errorText(err, 'The CV couldn’t be loaded — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const photoRemoved = () => {
    setRemoving(false);
    setProfile((prev) => ({ ...prev, photoUrl: null }));
    toast('The photo is removed, and the candidate has been told.');
    onChange();
  };

  const { basics, sections, hidden } = cv || {};
  return (
    <>
      <ContentSwap id={!cv ? 'closed' : showHidden ? 'all' : 'open'} className="stack">
        {cv ? (
          <>
            {hidden.length > 0 && (
              <Note
                tone="plain"
                icon="EyeOff"
                action={<button type="button" className="btn compact" onClick={() => setShowHidden((on) => !on)}>{showHidden ? 'Hide it again' : 'Show it too'}</button>}
              >
                {showHidden ? 'Shown here, but companies don’t see it:' : 'Kept off the CV by the candidate:'} {hidden.join(', ')}.
              </Note>
            )}
            <CvSheet card fit={788} className="cv-paper">
              <CvHeader
                photo={showHidden ? basics.photoUrl : basics.photo}
                initials={initials(basics.name)}
                name={basics.name}
                role={basics.role}
                years={basics.years}
                location={formatLocation(basics.location, basics.country)}
                contacts={contactGroups({
                  email: basics.email,
                  phone: basics.phone ? [basics.phoneCode || DEFAULT_PHONE_CODE, basics.phone].join(' ') : '',
                  linkedin: basics.linkedin,
                  links: basics.links,
                })}
              />
              <CvSections sections={showHidden ? allShown(sections) : sections} />
            </CvSheet>
            {canEdit && basics.photoUrl && (
              <div className="account-buttons"><button type="button" className="btn compact" onClick={() => setRemoving(true)}><Icon name="ImageOff" size={15} />Remove the photo</button></div>
            )}
          </>
        ) : (
          <section className="card cv-closed">
            <CardHead icon="Briefcase" title="The CV" sub="All of it, with the name and contact. It’s personal data, so each opening is recorded: who and when.">
              <button type="button" className="btn primary" disabled={busy} onClick={open}><Icon name="Eye" size={18} />{busy ? 'Opening…' : 'Open the CV'}</button>
            </CardHead>
            {error && <div className="card-body"><p className="red" role="alert">{error}</p></div>}
          </section>
        )}
      </ContentSwap>
      {removing && (
        <RemovePictureDialog
          what="photo"
          whose={basics.name || 'the candidate'}
          reader="the candidate"
          more="and it goes from the CVs companies unlocked too"
          remove={(reason) => removePhoto(candidateId, reason)}
          onClose={() => setRemoving(false)}
          onDone={photoRemoved}
        />
      )}
    </>
  );
};

export default CandidateCv;
