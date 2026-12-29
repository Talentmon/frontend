import { useState } from 'react';
import { EXAMPLE_CANDIDATE, EXAMPLE_UNLOCKED } from '../exampleCandidate';

/**
 * What was done with the example candidate, on this page only: nothing is sent anywhere. `card` is for ExampleCandidate,
 * `drawer` for the CV drawer, `reset` starts it over. `notify`: the page's toast.
 */
const useExampleCandidate = (notify) => {
  const [saved, setSaved] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [previewed, setPreviewed] = useState(false);
  const { id } = EXAMPLE_CANDIDATE;

  const toggleSaved = () => {
    setSaved(!saved);
    notify(saved ? 'Removed from bookmarks' : 'Saved on this example. Real candidates go to Bookmarked.');
  };
  const unlock = () => setUnlocked(true);

  return {
    previewed,
    reset: () => {
      setSaved(false);
      setUnlocked(false);
      setPreviewed(false);
    },
    card: { saved, unlocked, previewed, onSave: toggleSaved, onUnlock: unlock, onPreview: () => setPreviewed(true) },
    drawer: {
      candidates: [unlocked ? EXAMPLE_UNLOCKED : EXAMPLE_CANDIDATE],
      activeId: previewed ? id : null,
      onClose: () => setPreviewed(false),
      bookmarkedCandidates: saved ? [id] : [],
      purchasedCandidates: unlocked ? [id] : [],
      onBookmark: toggleSaved,
      onUnlock: unlock,
      linkContacts: false,
    },
  };
};

export default useExampleCandidate;
