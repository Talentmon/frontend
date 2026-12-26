import { useMemo, useState } from 'react';
import { formatLocation } from 'utils/countries';
import { candidateToBasics, sectionsFromBackend } from '../../candidate/candidate-profile/candidateApi';
import { CvHeader, CvSheet, contactGroups } from '../../candidate/candidate-profile/cv/CvParts';
import CvSections from '../../candidate/candidate-profile/cv/CvSections';
import { DEFAULT_PHONE_CODE, initials } from '../../candidate/candidate-profile/edit/data';
import { errorText, openCandidateCv } from '../adminApi';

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
 * candidate hides from the CV stays off it, with a switch to see that too.
 */
const CandidateCv = ({ candidateId, onOpened }) => {
  const [profile, setProfile] = useState(null);
  const [showHidden, setShowHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
      onOpened();
    } catch (err) {
      setError(errorText(err, 'The CV couldn’t be loaded — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (!cv) {
    return (
      <div className="card cd-closed">
        <div>
          <h3>The CV</h3>
          <p className="csub" style={{ margin: 0 }}>All of it, with the name and contact. It’s personal data, so each opening is recorded: who and when.</p>
          {error && <p className="csub cp-out" role="alert" style={{ margin: '8px 0 0' }}>{error}</p>}
        </div>
        <button type="button" className="btn-yes" disabled={busy} onClick={open}>{busy ? 'Opening…' : 'Open the CV'}</button>
      </div>
    );
  }

  const { basics, sections, hidden } = cv;
  return (
    <>
      {hidden.length > 0 && (
        <div className="note plain cd-hidden">
          <span>
            <b>{showHidden ? 'Shown here, but companies don’t see it:' : 'Kept off the CV by the candidate:'}</b> {hidden.join(', ')}.
          </span>
          <button type="button" className="btn-no" aria-pressed={showHidden} onClick={() => setShowHidden((on) => !on)}>{showHidden ? 'Hide it again' : 'Show it too'}</button>
        </div>
      )}
      <CvSheet card fit={788}>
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
    </>
  );
};

export default CandidateCv;
